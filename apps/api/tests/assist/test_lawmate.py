"""T-LAWMATE: Law-Mate answers only from the homepage's law text. Every passage exists in both languages; an AI answer
that cites nothing real, adds a number or uses a banned word is never shown; reused answers keep no question text;
the AI is called only with consent and within the per-minute cap; search finds the right law for real questions."""
import pytest

from app.modules.assist import embed, lawmate

needs_model = pytest.mark.skipif(not embed.available(), reason="text model not installed (npm run setup:ai)")


def test_corpus_has_every_part_of_know_the_law_in_both_languages():
    import json
    d = json.loads((lawmate.HOME / "data/law.json").read_text(encoding="utf-8"))
    ids = lawmate.ids()
    parts = (sum(len(a["sections"]) for a in d["acts"]) + len(d["situations"]) + len(d["steps"]) + 3 + len(d["who"])
             + len(d["support"]) + 2 + len(d["faq"]))  # 3: tribunals, PCA note, evidence + limits are 2 of them; 2: ready, updated
    kb = len(lawmate.embed.entries())
    assert len(ids) == len(set(ids)) == parts + 1 + kb
    assert {"csa-18", "penal-506", "const-43", "sit-hacked", "who-pcsw", "court-limits", "ready"} <= set(ids)
    for p in lawmate.corpus():
        assert p["refs"] or p["id"] == "faq-apps" or p["id"].startswith("kb-"), p["id"]
        assert all(p["text"][lang].strip() for lang in ("bn", "en")), p["id"]


def test_guard_drops_answers_that_add_numbers_cite_nothing_or_use_banned_words():
    ok = "Threatening to share is an offence under section 25. Call 16699 for free legal aid."
    assert lawmate.guard(ok, ["csa-25"])
    assert lawmate.guard("ধারা ২৫ অনুযায়ী হুমকিই অপরাধ।", ["csa-25"])  # Bangla digits are checked too
    assert not lawmate.guard(ok, [])  # cites nothing
    assert not lawmate.guard(ok, ["csa-999"])  # cites a passage that does not exist
    assert not lawmate.guard("It carries up to 99 years.", ["csa-25"])  # a number the law text does not contain
    assert not lawmate.guard("Call 01711000000 now.", ["csa-25"])  # an invented phone number
    assert not lawmate.guard("The victim can file.", ["csa-40"])
    assert not lawmate.guard("Even if the picture is fake, it is an offence.", ["csa-25"])


def test_reused_answers_are_keyed_by_a_hash_and_keep_no_question_text():
    q = "my private question about a threat"
    lawmate._remember(q, "en", {"answerable": True, "answer": "x", "ids": ["csa-25"]})
    assert lawmate.cached("  My private   QUESTION about a threat ", "en") is not None  # normalised
    assert lawmate.cached(q, "bn") is None  # per language
    assert all(q not in k for k in lawmate._answers)


def test_ai_calls_stop_at_the_per_minute_cap(monkeypatch):
    monkeypatch.setattr(lawmate, "PER_MINUTE", 2)
    lawmate._calls.clear()
    assert [lawmate._may_call() for _ in range(3)] == [True, True, False]
    lawmate._calls.clear()


def test_without_consent_the_ai_is_never_called(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setattr(lawmate, "ask_llm", lambda *a: pytest.fail("AI called without consent"))
    body = client.post("/api/assist/law", json={"text": "what if police refuse", "lang": "en"}).json()
    assert body["mode"] in ("search", "none") and body["answer"] is None


def test_with_consent_a_guarded_answer_comes_back_with_its_sources(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setattr(lawmate, "ask_llm", lambda q, lang, m, h, c: {"answerable": True, "answer": "Go to the tribunal.", "ids": ["csa-40"]})
    body = client.post("/api/assist/law", json={"text": "police refused", "lang": "en", "llm": True}).json()
    assert {k: body[k] for k in ("available", "mode", "ids", "answer", "answerable")} == {"available": True, "mode": "llm", "ids": ["csa-40"], "answer": "Go to the tribunal.", "answerable": True}
    assert body["cards"][0]["id"] == "csa-40" and body["cards"][0]["section"] == "csa-40" and body["cards"][0]["refs"][0]["n"] == 3


def test_a_failed_ai_answer_falls_back_to_the_sections(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setattr(lawmate, "ask_llm", lambda *a: None)
    monkeypatch.setattr(lawmate, "search", lambda q: ["csa-40"])
    body = client.post("/api/assist/law", json={"text": "police refused", "lang": "en", "llm": True}).json()
    assert body["mode"] == "search" and body["ids"] == ["csa-40"] and body["answer"] is None


def test_a_follow_up_carries_the_earlier_turn_to_search_and_to_the_ai(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    seen = {}
    monkeypatch.setattr(lawmate, "search", lambda q: [] if q == "and the penalty?" else ["csa-25"])
    monkeypatch.setattr(lawmate, "ask_llm", lambda q, lang, m, h, c: seen.setdefault("h", h) and None)
    body = client.post("/api/assist/law", json={"text": "and the penalty?", "lang": "en", "llm": True,
                                                 "history": [{"q": "someone threatens to share my photo", "a": "s.25 applies."}]}).json()
    assert body["ids"] == ["csa-25"]
    assert seen["h"] == (("someone threatens to share my photo", "s.25 applies."),)
    assert client.post("/api/assist/law", json={"text": "x", "history": [{"q": "a"}] * 4}).status_code == 422


def test_reused_answers_depend_on_the_earlier_turns():
    assert lawmate._key("and the penalty?", "en", (("threat", None),)) != lawmate._key("and the penalty?", "en", (("hacked", None),))


QUESTIONS = [
    ("the police station will not take my complaint", {"faq-police", "csa-40"}),
    ("someone threatens to post my photo unless I pay", {"faq-threat", "csa-25", "pca-8-2"}),
    ("আমার ছবি এআই দিয়ে বানিয়ে ছড়িয়েছে", {"faq-ai", "csa-2", "csa-25", "sit-ai"}),
    ("can I get money back for the harm", {"faq-compensation", "csa-30"}),
    ("where can I stay safely", {"faq-safe", "support-shelter"}),
    ("how long will the case take", {"faq-time", "csa-32"}),
    ("can my brother file the case for me", {"faq-helper", "csa-40"}),
    ("do screenshots count as evidence", {"faq-evidence", "ev-65b4", "ev-65b", "court-evidence"}),
    ("someone hacked my facebook account", {"sit-hacked", "csa-18", "csa-19"}),
    ("someone opened an account with my name and photos", {"sit-impersonation", "penal-500", "csa-22"}),
    ("my phone number and home address were posted online", {"sit-private", "const-43", "pdpo-sensitive"}),
    ("কেউ বেনামি আইডি থেকে আমাকে হুমকি দিচ্ছে", {"penal-507", "penal-506", "sit-harass", "sit-threat", "faq-threat"}),
]
OFF = ["recipe for biryani", "who won the cricket match", "how to learn python", "best phone to buy", "what is the capital of France", "weather today"]


@needs_model
def test_search_finds_the_law_for_real_questions_and_mostly_nothing_for_others():
    hits = sum(bool(set(lawmate.search(q) or []) & ok) for q, ok in QUESTIONS)
    assert hits >= len(QUESTIONS) - 2, hits
    assert sum(bool(lawmate.search(q)) for q in OFF) <= 1



def test_every_passage_has_a_card_in_both_languages():
    for pid in lawmate.ids():
        for lang in ("bn", "en"):
            c = lawmate.card(pid, lang)
            assert c and c["title"], (pid, lang)
    assert lawmate.card("who-blast", "en")["tel"] == "01715220220"
    assert lawmate.card("kb-stopncii", "bn")["steps"]


def test_each_visitor_and_the_day_have_a_cap(monkeypatch):
    monkeypatch.setattr(lawmate, "_calls", lawmate.deque())
    monkeypatch.setattr(lawmate, "_clients", {})
    assert all(lawmate._may_call("a") for _ in range(lawmate.PER_CLIENT))
    assert not lawmate._may_call("a") and lawmate._may_call("b")  # one visitor's limit does not block another
    monkeypatch.setattr(lawmate, "_spend", {"day": lawmate._today(), "usd": lawmate.DAILY_USD})
    assert not lawmate._may_call("c") and not lawmate.budget_left()


def test_spend_is_counted_from_the_real_token_counts(monkeypatch):
    monkeypatch.setattr(lawmate, "_spend", {"day": "", "usd": 0.0})
    usage = type("U", (), {"input_tokens": 100, "cache_creation_input_tokens": 0, "cache_read_input_tokens": 40_000, "output_tokens": 600})()
    lawmate._charge(usage)
    assert abs(lawmate.spent_today() - (100 * 0.10 + 40_000 * 0.01 + 600 * 0.50) / 1e6) < 1e-12


def test_the_ai_switch_is_hidden_when_the_budget_is_spent(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setattr(lawmate, "budget_left", lambda: False)
    assert client.get("/api/assist/info").json()["llm"] is False
