"""Routes of `assist` (p7-taeen): meaning-based search over the verified answers, and an optional LLM re-check.

Only the question comes in (at most 500 characters); only entry ids and scores go out. Nothing is stored or logged
beyond the audit line every request gets (method, path, status, time). Answers are always the verified entries
themselves: neither the model nor the LLM writes any text the person sees.

The LLM step is off unless the server has DEEPTRACE_LLM_API_KEY, DEEPTRACE_LLM_MODEL (and optionally
DEEPTRACE_LLM_BASE_URL, any OpenAI-compatible chat endpoint) AND the person ticked the consent for this question,
because the question then leaves this computer. The LLM may only choose among the candidate ids; anything else is
dropped, and any error falls back to the local ranking.
"""
import json
import os

import httpx
from fastapi import APIRouter
from fastapi.concurrency import run_in_threadpool
from pydantic import Field

from app.core.contracts import Strict

from . import embed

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


def _llm_config() -> tuple[str, str, str] | None:
    key, model = os.environ.get("DEEPTRACE_LLM_API_KEY"), os.environ.get("DEEPTRACE_LLM_MODEL")
    base = os.environ.get("DEEPTRACE_LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    return (key, model, base) if key and model else None


PROMPT = ("You route a survivor's question to verified help pages. Reply with JSON only: {\"ids\": [...]} listing, "
          "best first, at most 3 ids from the candidates that directly answer the question, or {\"ids\": []} if none "
          "does. Never write anything else.")


def _llm_choose(question: str, candidates: list[str]) -> list[str] | None:
    """The LLM's choice among the candidate ids; None on any error or a reply that is not that."""
    cfg = _llm_config()
    if not cfg:
        return None
    key, model, base = cfg
    titles = {e["id"]: e["title"]["en"] for e in embed.entries()}
    listing = "\n".join(f"{i}: {titles[i]}" for i in candidates)
    try:
        r = httpx.post(f"{base}/chat/completions", timeout=15, headers={"Authorization": f"Bearer {key}"}, json={
            "model": model, "temperature": 0, "max_tokens": 60,
            "messages": [{"role": "system", "content": PROMPT},
                         {"role": "user", "content": f"Candidates:\n{listing}\n\nQuestion: {question}"}]})
        r.raise_for_status()
        text = r.json()["choices"][0]["message"]["content"]
        ids = json.loads(text[text.index("{"): text.rindex("}") + 1])["ids"]
        return [i for i in ids if i in candidates][:3]
    except Exception:  # network, quota, a malformed reply: keep the local ranking
        return None


@router.get("/info", response_model=AssistInfo)
def info() -> AssistInfo:
    """Whether meaning-based search and the LLM step are installed here (the screen offers the consent only then)."""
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
