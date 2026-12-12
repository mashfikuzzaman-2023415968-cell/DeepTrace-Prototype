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
import os
import re
import threading
import time
from collections import OrderedDict, deque
from functools import lru_cache

from . import embed

HOME = embed.ROOT / "apps/web/src/modules/home"
LANGS = ("bn", "en")
FIRST = 0.055  # the best passage must lead the average by this much (recalibrated on 88 passages: tests/assist/test_lawmate.py)
LEAD = 0.035  # and every other passage shown by this much
TOP = 3
PER_MINUTE = 20
MAX_TOKENS = 1500  # Bangla answers run 500-800 tokens; thinking is off (faster, and it passed the guard more often)
CACHE_SIZE = 256

BANNED = re.compile(r"\b(victims?|perpetrators?|dangerous|fake|real|authentic|abusive)\b|your fault|ভিকটিম", re.I)
BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")


@lru_cache(maxsize=1)
def corpus() -> list[dict]:
    """Every passage of Know the law: id, the [n] references, and its text in both languages."""
    data = json.loads((HOME / "data/law.json").read_text(encoding="utf-8"))
    t = {lang: json.loads((HOME / f"i18n/{lang}.json").read_text(encoding="utf-8"))["law"] for lang in LANGS}
    act_of = {s: a for a in data["acts"] for s in a["sections"]}
    out = []

    def add(pid: str, refs: list[int], body, ask=None):
        p = {"id": pid, "refs": refs, "text": {lang: body(lang) for lang in LANGS}}
        if ask:
            p["ask"] = ask
        out.append(p)

    for act in data["acts"]:
        for s in act["sections"]:
            def sec(lang, s=s, act=act):
                x = t[lang]["sec"][s]
                pen = f" {t[lang]['acts']['pen']}: {x['pen']}." if "pen" in x else ""
                return f"{t[lang]['acts'][act['id']]['name']}, {x['name']}. {x['says']} {x['means']}{pen}"
            add(s, [act["ref"]], sec)
    for sit in data["situations"]:
        def situation(lang, sit=sit):
            x, L = t[lang]["sit"][sit["id"]], t[lang]["sit"]
            laws = "; ".join(f"{t[lang]['acts'][act_of[s]['id']]['name']} {t[lang]['sec'][s]['name']}" for s in sit["sections"])
            return (f"{x['label']}. {x['lead']} {L['laws']}: {laws}. {L['first']}: {x['first']} {L['also']}: {x['also']} "
                    f"{L['keep']}: {x['keep']}")
        add(f"sit-{sit['id']}", sorted({act_of[s]["ref"] for s in sit["sections"]}), situation,
            [t[lang]["sit"][sit["id"]]["label"] for lang in LANGS])
    for step in data["steps"]:
        add(f"court-{step}", [3], lambda lang, st=step: f"{t[lang]['court']['title']}: {t[lang]['court'][st]['t']} ({t[lang]['court'][st]['s']}). {t[lang]['court'][st]['b']}")
    add("court-tribunals", [14], lambda lang: t[lang]["court"]["tribunals"])
    add("court-pca", [4], lambda lang: t[lang]["court"]["pca"])
    add("court-evidence", [5], lambda lang: f"{t[lang]['court']['evTitle']}: " + " ".join(t[lang]["court"][e] for e in data["evidence"]))
    add("court-limits", [3, 7], lambda lang: f"{t[lang]['court']['limitsTitle']}: " + " ".join(t[lang]["court"][x] for x in data["limits"]))
    for w in data["who"]:
        def who(lang, w=w):
            tel = f" {t[lang]['who']['call'].replace('{{number}}', w['tel'])}." if w.get("tel") else ""
            return f"{t[lang]['who'][w['id']]['name']}. {t[lang]['who'][w['id']]['role']}{tel}"
        add(f"who-{w['id']}", [w["ref"]], who)
    for w in data["support"]:
        add(f"support-{w['id']}", [w["ref"]], lambda lang, w=w: f"{t[lang]['support'][w['id']]['name']}. {t[lang]['support'][w['id']]['role']}")
    add("ready", sorted({c["ref"] for c in data["checklist"]}),
        lambda lang: f"{t[lang]['ready']['title']}: " + " ".join(t[lang]["ready"][c["id"]] for c in data["checklist"]))
    add("law-updated", [3], lambda lang: t[lang]["updated"])
    for f in data["faq"]:
        add(f"faq-{f['id']}", f["refs"], lambda lang, f=f: f"{t[lang]['faq'][f['id']]['q']} {t[lang]['faq'][f['id']]['a']}",
            [t[lang]["faq"][f["id"]]["q"] for lang in LANGS])
    # the in-app assistant's verified practical answers (platform reporting, StopNCII, evidence, support), so one
    # question gets both the steps and the law; each keeps its own source and checked date instead of an [n]
    for e in embed.entries():
        add(f"kb-{e['id']}", [], lambda lang, e=e: f"{e['title'][lang]}: " + " ".join(e["steps"][lang]) + f" ({e['source']})",
            [e["title"][lang] for lang in LANGS])
    return out


@lru_cache(maxsize=1)
def _texts() -> tuple[dict, dict, dict]:
    data = json.loads((HOME / "data/law.json").read_text(encoding="utf-8"))
    i18n = {lang: json.loads((HOME / f"i18n/{lang}.json").read_text(encoding="utf-8")) for lang in LANGS}
    return data, i18n, {e["id"]: e for e in embed.entries()}


def card(pid: str, lang: str) -> dict | None:
    """What a screen shows for one passage, in one language: title, body, sources and where it leads. Both the
    homepage and the in-app assistant render these, so the two never disagree."""
    data, i18n, kb = _texts()
    L, ref = i18n[lang]["law"], i18n[lang]["ref"]
    refs = lambda ns: [{"n": n, "label": ref.get(str(n), "")} for n in ns]  # noqa: E731
    act_of = {s: a for a in data["acts"] for s in a["sections"]}
    if pid.startswith("kb-") and pid[3:] in kb:
        e = kb[pid[3:]]
        return {"id": pid, "title": e["title"][lang], "steps": e["steps"][lang], "source": e["source"],
                "checked": e["lastVerified"], "route": e.get("route"), "tel": e.get("tel")}
    if pid in act_of:
        a, x = act_of[pid], L["sec"][pid]
        return {"id": pid, "title": f"{L['acts'][a['id']]['name']}, {x['name']}", "body": x["means"], "pen": x.get("pen"),
                "refs": refs([a["ref"]]), "section": pid}
    kind, _, key = pid.partition("-")
    if kind == "sit":
        s = next((x for x in data["situations"] if x["id"] == key), None)
        return s and {"id": pid, "title": L["sit"][key]["label"], "body": f"{L['sit'][key]['lead']} {L['sit'][key]['first']}",
                      "refs": refs(sorted({act_of[x]["ref"] for x in s["sections"]})), "section": s["sections"][0]}
    if kind == "who":
        w = next((x for x in data["who"] if x["id"] == key), None)
        return w and {"id": pid, "title": L["who"][key]["name"], "body": L["who"][key]["role"], "refs": refs([w["ref"]]), "tel": w.get("tel")}
    if kind == "support":
        w = next((x for x in data["support"] if x["id"] == key), None)
        return w and {"id": pid, "title": L["support"][key]["name"], "body": L["support"][key]["role"], "refs": refs([w["ref"]])}
    if kind == "faq":
        f = next((x for x in data["faq"] if x["id"] == key), None)
        return f and {"id": pid, "title": L["faq"][key]["q"], "body": L["faq"][key]["a"], "refs": refs(f["refs"]), "section": f.get("section")}
    c = L["court"]
    fixed = {"court-evidence": (c["evTitle"], " ".join(c[e] for e in data["evidence"]), [5]),
             "court-limits": (c["limitsTitle"], " ".join(c[x] for x in data["limits"]), [3, 7]),
             "court-tribunals": (c["title"], c["tribunals"], [14]), "court-pca": (c["title"], c["pca"], [4]),
             "ready": (L["ready"]["title"], " ".join(L["ready"][x["id"]] for x in data["checklist"]), sorted({x["ref"] for x in data["checklist"]})),
             "law-updated": (L["title"], L["updated"], [3])}
    if pid in fixed:
        title, body, ns = fixed[pid]
        return {"id": pid, "title": title, "body": body, "refs": refs(ns)}
    if kind == "court" and key in data["steps"]:
        return {"id": pid, "title": c[key]["t"], "body": c[key]["b"], "refs": refs([3])}
    return None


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


SYSTEM = """You are Law-Mate inside DeepTrace, a free app for people facing image-based abuse and other online harm in
Bangladesh. You give legal information, never legal advice, and only from the LAW TEXT below (each passage starts
with its id). The LAW TEXT covers the laws, what each section means, situations, the complaint-to-verdict steps,
evidence, what the law does not do, who does what (with checked phone numbers) and how to get ready.

How to answer:
1. Start with the direct answer to what was asked, in one sentence.
2. Then what the law says: name the law and the section (for example "Cyber Suraksha Act 2026, s.25") and, when it
   matters, the maximum punishment exactly as the LAW TEXT gives it.
3. Then one to three practical next steps from the LAW TEXT: where to go, what to keep, who can help (with the phone
   number when the LAW TEXT gives one). Start each step on a new line with "- ".
Keep it under about 110 words in either language. Plain, calm words in the language asked for. Speak to the person
as "you". Never mention "the LAW TEXT"; call it "the laws here" if you must refer to it.
If the LAW TEXT covers only part of the question, answer that part and say plainly what it does not cover; for that
part suggest free legal aid on 16699. If the question is about law, rights or getting help but the LAW TEXT does not
cover it at all, set answerable to true, say plainly that the laws here do not cover it yet, and point to free legal
aid on 16699 (cite who-nlaso) and to the national helpline 109 when it fits. Be honest about limits the LAW TEXT states (for example: no legal duty on
platforms to remove content, coverage that is only by interpretation, no separate offence for pretending to be someone).
If the question has nothing to do with law, rights, safety or getting help, set answerable to false and leave
answer empty. Earlier turns of the conversation are only there to understand a follow-up question.

Rules:
- Use only the LAW TEXT. Never add a law, section, penalty, date, number or phone number that is not in it.
- List in cites the ids of every passage you used, most important first.
- Never use the words victim, perpetrator, dangerous, fake, real, authentic or abusive; say "the person harmed",
  "an account pretending to be you", "AI-made or edited".
- Never use he, she, him, her or his for anyone, even when the question does; say "the person", "they" or "the account"
  (write "to force you into marriage", not "to make you marry him").
- Never say anything is the person's fault. Never promise an outcome. Never tell the person what they must do.
- When the person may be in danger now, say first: call 999.

LAW TEXT
"""


@lru_cache(maxsize=1)
def _law_text() -> str:
    return "\n".join(f"[{p['id']}] {p['text']['en']} | {p['text']['bn']}" for p in corpus())


_answers: OrderedDict[str, dict] = OrderedDict()
_calls: deque[float] = deque()
_lock = threading.Lock()


def _key(question: str, lang: str, history: tuple = ()) -> str:
    """A hash of the normalised question and earlier turns, so reused answers never keep what was asked."""
    norm = " | ".join(" ".join((x or "").lower().split()) for turn in history for x in turn) + f" || {' '.join(question.lower().split())}"
    return hashlib.sha256(f"{lang}|{norm}".encode()).hexdigest()


def cached(question: str, lang: str, history: tuple = ()) -> dict | None:
    k = _key(question, lang, history)
    with _lock:
        hit = _answers.get(k)
        if hit is not None:
            _answers.move_to_end(k)
        return hit


def _remember(question: str, lang: str, result: dict, history: tuple = ()) -> None:
    with _lock:
        _answers[_key(question, lang, history)] = result
        while len(_answers) > CACHE_SIZE:
            _answers.popitem(last=False)


# Cost controls. The key stays on the server; the AI runs only with the person's consent; on top of that:
PER_CLIENT = 8  # AI answers per visitor per 10 minutes (a visitor is a salted hash of the address, memory only)
CLIENT_WINDOW = 600
DAILY_USD = float(os.environ.get("DEEPTRACE_LLM_DAILY_USD", "2"))  # hard stop for the day; search keeps working
# Claude Haiku 5.5, USD per million tokens (Anthropic price list, Dec 2026): input, 1-hour cache write, cache read, output
PRICE = {"input": 0.10, "cache_write": 0.20, "cache_read": 0.01, "output": 0.50}
_SALT = os.urandom(16)
_clients: dict[str, deque[float]] = {}
_spend = {"day": "", "usd": 0.0}


def _today() -> str:
    return time.strftime("%Y-%m-%d", time.gmtime(time.time() + 6 * 3600))  # Dhaka date


def spent_today() -> float:
    with _lock:
        return _spend["usd"] if _spend["day"] == _today() else 0.0


def budget_left() -> bool:
    """False once today's AI spend reaches DEEPTRACE_LLM_DAILY_USD; the screen then hides the AI switch."""
    return spent_today() < DAILY_USD


def _charge(usage) -> None:
    """Adds one call's real cost, from the token counts the API returned."""
    usd = (getattr(usage, "input_tokens", 0) * PRICE["input"] + (getattr(usage, "cache_creation_input_tokens", 0) or 0) * PRICE["cache_write"]
           + (getattr(usage, "cache_read_input_tokens", 0) or 0) * PRICE["cache_read"] + getattr(usage, "output_tokens", 0) * PRICE["output"]) / 1e6
    with _lock:
        if _spend["day"] != _today():
            _spend.update(day=_today(), usd=0.0)
        _spend["usd"] += usd


def client_key(address: str) -> str:
    """A salted hash of the visitor's address: enough to rate-limit, useless to identify anyone, never stored."""
    return hashlib.sha256(_SALT + address.encode()).hexdigest()[:16]


def _may_call(client: str = "") -> bool:
    """The caps on AI calls: per minute overall, per visitor per 10 minutes, and the daily budget."""
    now = time.monotonic()
    with _lock:
        while _calls and now - _calls[0] > 60:
            _calls.popleft()
        mine = _clients.setdefault(client, deque())
        while mine and now - mine[0] > CLIENT_WINDOW:
            mine.popleft()
        if len(_calls) >= PER_MINUTE or len(mine) >= PER_CLIENT or (_spend["day"] == _today() and _spend["usd"] >= DAILY_USD):
            return False
        if len(_clients) > 10_000:  # forget idle visitors so memory stays small
            for k in [k for k, v in _clients.items() if not v and k != client]:
                del _clients[k]
        _calls.append(now)
        mine.append(now)
        return True


def _schema() -> dict:
    return {"type": "object", "additionalProperties": False, "required": ["answerable", "answer", "cites"],
            "properties": {"answerable": {"type": "boolean"}, "answer": {"type": "string"},
                           "cites": {"type": "array", "items": {"type": "string", "enum": ids()}}}}


def _system() -> list[dict]:
    # the rules and the law text never change, so they are cached (1 hour) and later questions pay the cached rate
    return [{"type": "text", "text": SYSTEM + _law_text(), "cache_control": {"type": "ephemeral", "ttl": "1h"}}]


WARM_EVERY = 50 * 60  # seconds; the cache lives 1 hour
_warmed = 0.0


def warm(model: str) -> None:
    """Writes the law text into the prompt cache before anyone asks, so the first real question is not slowed by it
    (a cold write plus a Bangla answer can pass the 6.5 s limit). No question or personal data is sent."""
    global _warmed
    with _lock:
        if time.monotonic() - _warmed < WARM_EVERY:
            return
        _warmed = time.monotonic()
    try:
        import anthropic
        if not budget_left():
            return
        r = anthropic.Anthropic(timeout=30, max_retries=1).messages.create(
            model=model, max_tokens=64, system=_system(),
            thinking={"type": "disabled"}, output_config={"effort": "low", "format": {"type": "json_schema", "schema": _schema()}},
            messages=[{"role": "user", "content": "Answer in English.\n\nQuestion: (cache warm-up, reply not answerable)"}])
        _charge(r.usage)
    except Exception:  # no package, no network or no key: the first question is just slower
        logging.getLogger(__name__).warning("law-mate warm-up failed", exc_info=True)
        _warmed = 0.0


def _earlier(history: tuple) -> str:
    """Earlier turns as plain text after the cached prefix (so the cache still hits)."""
    if not history:
        return ""
    lines = "\n".join(f"Q: {q}\nA: {(a or '(sections shown, no written answer)')[:800]}" for q, a in history)
    return f"Earlier in this conversation (context only):\n{lines}\n\n"


def ask_llm(question: str, lang: str, model: str, history: tuple = (), client: str = "") -> dict | None:
    """Claude's answer from the law text, or None (no package, cap reached, error, or the answer failed `guard`).
    `history` is up to three earlier (question, answer) pairs, for follow-ups. A guarded answer is cached, including
    "not answerable"."""
    hit = cached(question, lang, history)
    if hit is not None:
        return hit
    if not _may_call(client):
        return None
    try:
        import anthropic
    except ImportError:
        return None
    language = "Bangla" if lang == "bn" else "English"
    try:
        # the app gives up at 8 s, so stop at 6.5 s and still return the search results in time
        r = anthropic.Anthropic(timeout=6.5, max_retries=0).messages.create(
            model=model, max_tokens=MAX_TOKENS,
            system=_system(),
            thinking={"type": "disabled"}, output_config={"effort": "low", "format": {"type": "json_schema", "schema": _schema()}},
            messages=[{"role": "user", "content": f"Answer in {language}.\n\n{_earlier(history)}Question: {question}"}])
        _charge(r.usage)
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
    _remember(question, lang, result, history)
    return result
