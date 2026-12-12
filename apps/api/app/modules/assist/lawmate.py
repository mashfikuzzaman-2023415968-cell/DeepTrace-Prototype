"""Law-Mate (p7-taeen): questions about Bangladesh law on image-based abuse, answered only from the homepage's law text.

The corpus is the homepage's Know the law content (proposal 9.1 to 9.5, refs [3] to [14], [19], [49] to [51]): 33
sections, 13 answers and 3 support places, each in Bangla and English, read from the web app's files so there is one
source. Search runs on this computer (multilingual-e5-small, as `embed`). The optional AI answer (Claude Haiku 5.5) runs
only with the person's consent for that question and may only use this text; `guard` throws away any answer that cites
nothing, names a number the text does not contain, or uses a banned word, and the person sees the sections instead.

Cost: the corpus is a cached system prompt; answers are reused by a hash of the question (the question itself is not
kept); at most `PER_MINUTE` AI calls a minute; answers are capped at `MAX_TOKENS`.
"""
import hashlib
import json
import logging
import re
import threading
import time
from collections import OrderedDict, deque
from functools import lru_cache

from . import embed

HOME = embed.ROOT / "apps/web/src/modules/home"
LANGS = ("bn", "en")
FIRST = 0.045  # the best passage must lead the average by this much (calibrated: tests/assist/test_lawmate.py)
LEAD = 0.035  # and every other passage shown by this much
TOP = 3
PER_MINUTE = 20
MAX_TOKENS = 3000  # Bangla answers run ~600 tokens; thinking adds more
CACHE_SIZE = 256

BANNED = re.compile(r"\b(victims?|perpetrators?|dangerous|fake|real|authentic|abusive)\b|your fault|ভিকটিম", re.I)
BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")


@lru_cache(maxsize=1)
def corpus() -> list[dict]:
    """Every passage: id, the [n] references, and its text in both languages."""
    data = json.loads((HOME / "data/law.json").read_text(encoding="utf-8"))
    text = {lang: json.loads((HOME / f"i18n/{lang}.json").read_text(encoding="utf-8"))["law"] for lang in LANGS}
    out = []
    for act in data["acts"]:
        for s in act["sections"]:
            def body(lang: str, s=s, act=act) -> str:
                sec = text[lang]["sec"][s]
                pen = f" {text[lang]['acts']['pen']}: {sec['pen']}." if "pen" in sec else ""
                return f"{text[lang]['acts'][act['id']]['name']}, {sec['name']}. {sec['says']} {sec['means']}{pen}"
            out.append({"id": s, "refs": [act["ref"]], "text": {lang: body(lang) for lang in LANGS}})
    for f in data["faq"]:
        out.append({"id": f"faq-{f['id']}", "refs": f["refs"], "ask": [text[lang]["faq"][f["id"]]["q"] for lang in LANGS],
                    "text": {lang: f"{text[lang]['faq'][f['id']]['q']} {text[lang]['faq'][f['id']]['a']}" for lang in LANGS}})
    for w in data["support"]:
        out.append({"id": f"support-{w['id']}", "refs": [w["ref"]],
                    "text": {lang: f"{text[lang]['support'][w['id']]['name']}. {text[lang]['support'][w['id']]['role']}" for lang in LANGS}})
    return out


def ids() -> list[str]:
    return [p["id"] for p in corpus()]


_index_lock = threading.Lock()
_built = None


def _index():
    """(passage id of each row, row vectors), built once; None while the model is unavailable."""
    global _built
    with _index_lock:
        if _built is None:
            owner, rows = [], []
            for p in corpus():
                r = [f"passage: {p['text'][lang]}" for lang in LANGS] + [f"query: {q}" for q in p.get("ask", [])]
                owner += [p["id"]] * len(r)
                rows += r
            vecs = embed.encode(rows)
            _built = (owner, vecs) if vecs is not None else None
        return _built


def search(question: str, k: int = TOP) -> list[str] | None:
    """The passages with a clear lead over the average, best first; None when the model cannot load."""
    idx = _index()
    q = embed.encode([f"query: {question}"])
    if idx is None or q is None:
        return None
    owner, vecs = idx
    best: dict[str, float] = {}
    for i, s in zip(owner, (vecs @ q[0]).tolist()):
        best[i] = max(best.get(i, -1.0), s)
    mean = sum(best.values()) / len(best)
    ranked = sorted(((i, s - mean) for i, s in best.items()), key=lambda x: -x[1])
    if not ranked or ranked[0][1] < FIRST:
        return []
    return [i for i, lead in ranked[:k] if lead >= LEAD]


@lru_cache(maxsize=1)
def _numbers() -> frozenset[str]:
    """Every number the corpus contains (section numbers, years, penalties, phone numbers)."""
    nums = set()
    for p in corpus():
        for lang in LANGS:
            nums.update(re.findall(r"\d+", p["text"][lang].translate(BN_DIGITS).replace(",", "")))
    return frozenset(nums)


def guard(answer: str, cites: list[str]) -> bool:
    """True when an AI answer may be shown: it cites at least one real passage, every number in it is in the corpus,
    and it uses none of the words the app never uses."""
    if not answer.strip() or not cites or not set(cites) <= set(ids()) or BANNED.search(answer):
        return False
    return set(re.findall(r"\d+", answer.translate(BN_DIGITS).replace(",", ""))) <= _numbers()


SYSTEM = """You are Law-Mate inside DeepTrace, a free app for people facing image-based abuse in Bangladesh.
You give legal information, never legal advice, and only from the LAW TEXT below (each passage starts with its id).

Rules:
- Use only the LAW TEXT. Never add a law, section, penalty, date, number or phone number that is not in it.
- If the LAW TEXT does not answer the question, set answerable to false and leave answer empty.
- Write 2 to 5 short, plain, calm sentences in the language asked for. Speak to the person as "you".
- List in cites the ids of every passage you used.
- Never use the words victim, perpetrator, dangerous, fake, real, authentic or abusive; say "the person harmed".
- Never say anything is the person's fault. Never promise an outcome.
- When the person may be in danger now, say first: call 999.

LAW TEXT
"""


@lru_cache(maxsize=1)
def _law_text() -> str:
    return "\n".join(f"[{p['id']}] {p['text']['en']} | {p['text']['bn']}" for p in corpus())


_answers: OrderedDict[str, dict] = OrderedDict()
_calls: deque[float] = deque()
_lock = threading.Lock()


def _key(question: str, lang: str) -> str:
    """A hash of the normalised question, so reused answers never keep what was asked."""
    return hashlib.sha256(f"{lang}|{' '.join(question.lower().split())}".encode()).hexdigest()


def cached(question: str, lang: str) -> dict | None:
    with _lock:
        hit = _answers.get(_key(question, lang))
        if hit is not None:
            _answers.move_to_end(_key(question, lang))
        return hit


def _remember(question: str, lang: str, result: dict) -> None:
    with _lock:
        _answers[_key(question, lang)] = result
        while len(_answers) > CACHE_SIZE:
            _answers.popitem(last=False)


def _may_call() -> bool:
    """The per-minute cap on AI calls (cost and abuse control)."""
    now = time.monotonic()
    with _lock:
        while _calls and now - _calls[0] > 60:
            _calls.popleft()
        if len(_calls) >= PER_MINUTE:
            return False
        _calls.append(now)
        return True


def ask_llm(question: str, lang: str, model: str) -> dict | None:
    """Claude's answer from the law text, or None (no package, cap reached, error, or the answer failed `guard`).
    A guarded answer is cached, including "not answerable"."""
    hit = cached(question, lang)
    if hit is not None:
        return hit
    if not _may_call():
        return None
    try:
        import anthropic
    except ImportError:
        return None
    schema = {"type": "object", "additionalProperties": False, "required": ["answerable", "answer", "cites"],
              "properties": {"answerable": {"type": "boolean"}, "answer": {"type": "string"},
                             "cites": {"type": "array", "items": {"type": "string", "enum": ids()}}}}
    language = "Bangla" if lang == "bn" else "English"
    try:
        # the app gives up at 8 s, so stop at 6.5 s and still return the search results in time
        r = anthropic.Anthropic(timeout=6.5, max_retries=0).messages.create(
            model=model, max_tokens=MAX_TOKENS,
            # the rules and the law text never change, so they are cached and later questions pay the cached rate
            system=[{"type": "text", "text": SYSTEM + _law_text(), "cache_control": {"type": "ephemeral"}}],
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
            messages=[{"role": "user", "content": f"Answer in {language}.\n\nQuestion: {question}"}])
        if r.stop_reason != "end_turn":
            return None
        got = json.loads(next(b.text for b in r.content if b.type == "text"))
    except Exception:  # network, quota, refusal or a malformed reply: the sections are shown instead
        logging.getLogger(__name__).warning("law-mate answer failed", exc_info=True)
        return None
    cites = [c for c in dict.fromkeys(got.get("cites", [])) if c in ids()][:5]
    if not got.get("answerable"):
        result = {"answerable": False, "answer": None, "ids": cites}
    elif guard(got.get("answer", ""), cites):
        result = {"answerable": True, "answer": got["answer"].strip(), "ids": cites}
    else:
        return None
    _remember(question, lang, result)
    return result
