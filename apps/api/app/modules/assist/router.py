"""Routes of `assist` (p7-taeen): meaning-based search over the verified answers, and an optional LLM re-check.

Only the question comes in (at most 500 characters); only entry ids and scores go out. Nothing is stored or logged
beyond the audit line every request gets (method, path, status, time). Answers are always the verified entries
themselves: neither the model nor the LLM writes any text the person sees.

The LLM step (Claude Haiku 5.5 by default, DEEPTRACE_LLM_MODEL to change) is off unless the server has
ANTHROPIC_API_KEY in apps/api/.env (git-ignored) AND the person ticked the consent for this question,
because the question then leaves this computer. The LLM may only choose among the candidate ids; anything else is
dropped, and any error falls back to the local ranking.
"""
import json
import os
import threading

from fastapi import APIRouter
from fastapi.concurrency import run_in_threadpool
from typing import Literal

from pydantic import Field

from app.core.contracts import Strict

from . import embed, lawmate

router = APIRouter()


LEAD = 0.04  # calibrated on tests/assist/questions.json (docs/work/p7-taeen/decisions.md)
CANDIDATES = 8


class RankRequest(Strict):
    text: str = Field(min_length=1, max_length=500)
    llm: bool = False  # the person's consent to send this one question to the LLM


class Ranked(Strict):
    id: str
    score: float


class RankResult(Strict):
    available: bool
    llm: bool = False  # True when the LLM actually chose the answers
    entries: list[Ranked] = []


class AssistInfo(Strict):
    available: bool
    llm: bool
    model: str


def _llm_config() -> str | None:
    """The Claude model for the optional re-check, when the server has an Anthropic key (apps/api/.env, git-ignored)."""
    return os.environ.get("DEEPTRACE_LLM_MODEL", "claude-haiku-5-5") if os.environ.get("ANTHROPIC_API_KEY") else None


def _warm() -> None:
    """Builds both indexes (the assistant's and Law-Mate's) so the first question never waits for them. In the demo
    build with an AI key it also writes Law-Mate's prompt cache (dev and tests never call out)."""
    embed._index()
    lawmate._index()
    model = _llm_config()
    if model and os.environ.get("DEEPTRACE_SERVE_WEB"):
        lawmate.warm(model)


# The demo build (`npm run demo`) loads the language model as the server starts, so the first question on stage
# never waits for it; dev and tests stay lazy.
if os.environ.get("DEEPTRACE_SERVE_WEB") and embed.available():
    threading.Thread(target=_warm, daemon=True).start()


SYSTEM = ("You route a survivor's question to verified help pages. Choose, best first, at most 3 candidate ids that "
          "directly answer the question; choose none if no candidate does. Questions may be in Bangla or English.")


def _llm_choose(question: str, candidates: list[str]) -> list[str] | None:
    """Claude's choice among the candidate ids (structured output: an enum of the candidates, so it cannot write
    anything else); None on any error, and the local ranking stands."""
    model = _llm_config()
    if not model:
        return None
    try:
        import anthropic
    except ImportError:
        return None
    titles = {e["id"]: e["title"]["en"] for e in embed.entries()}
    listing = "\n".join(f"{i}: {titles[i]}" for i in candidates)
    schema = {"type": "object", "additionalProperties": False, "required": ["ids"],
              "properties": {"ids": {"type": "array", "items": {"type": "string", "enum": candidates}}}}
    try:
        r = anthropic.Anthropic(timeout=20, max_retries=1).messages.create(
            model=model, max_tokens=1024, system=SYSTEM, output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
            messages=[{"role": "user", "content": f"Candidates:\n{listing}\n\nQuestion: {question}"}])
        if r.stop_reason != "end_turn":
            return None
        text = next(b.text for b in r.content if b.type == "text")
        return [i for i in json.loads(text)["ids"] if i in candidates][:3]
    except Exception:  # network, quota, refusal or a malformed reply: keep the local ranking
        return None


@router.get("/info", response_model=AssistInfo)
def info() -> AssistInfo:
    """Whether meaning-based search and the LLM step are installed here (the screen offers the consent only then).

    The chat asks this when it opens, so the language model loads in the background before the first question.
    """
    if embed.available():
        threading.Thread(target=_warm, daemon=True).start()
    return AssistInfo(available=embed.available(), llm=_llm_config() is not None, model=embed.MODEL_ID)


@router.post("/rank", response_model=RankResult)
async def rank(body: RankRequest) -> RankResult:
    """The verified entries that answer the question, best first, each with its lead over the average entry."""
    ranked = await run_in_threadpool(embed.rank, body.text, CANDIDATES)
    if ranked is None:
        return RankResult(available=False)
    if body.llm:
        chosen = await run_in_threadpool(_llm_choose, body.text, [i for i, _ in ranked])
        if chosen is not None:
            score = dict(ranked)
            return RankResult(available=True, llm=True, entries=[Ranked(id=i, score=score[i]) for i in chosen])
    return RankResult(available=True, entries=[Ranked(id=i, score=s) for i, s in ranked if s >= LEAD][:3])


class LawTurn(Strict):
    q: str = Field(min_length=1, max_length=500)
    a: str | None = Field(default=None, max_length=2000)


class LawRequest(Strict):
    text: str = Field(min_length=1, max_length=500)
    history: list[LawTurn] = Field(default=[], max_length=3)  # earlier turns, only for follow-up questions
    lang: Literal["bn", "en"] = "bn"
    llm: bool = False  # the person's consent to send this one question to the AI


class LawResult(Strict):
    available: bool  # False: neither search nor the AI could run; the page searches by keyword instead
    mode: Literal["search", "llm", "none"] = "none"
    ids: list[str] = []  # passages of the law text, best first
    answer: str | None = None  # the AI's guarded answer, only in mode "llm"
    answerable: bool | None = None  # the AI found no answer in the law text


@router.post("/law", response_model=LawResult)
async def law(body: LawRequest) -> LawResult:
    """Law-Mate: the law passages that answer the question, and, with consent, a short answer written only from them."""
    found = await run_in_threadpool(lawmate.search, body.text)
    if found == [] and body.history:  # a short follow-up ("and the penalty?") is searched with the question before it
        found = await run_in_threadpool(lawmate.search, f"{body.history[-1].q} {body.text}")
    model = _llm_config()
    if body.llm and model:
        history = tuple((t.q, t.a) for t in body.history)
        got = await run_in_threadpool(lawmate.ask_llm, body.text, body.lang, model, history)
        if got is not None:
            ids = got["ids"] or (found or [])
            return LawResult(available=True, mode="llm", ids=ids, answer=got["answer"], answerable=got["answerable"])
    if found is None:
        return LawResult(available=False)
    return LawResult(available=True, mode="search", ids=found)
