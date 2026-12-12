"""T-LAWMATE: Law-Mate answers only from the homepage's law text. Every passage exists in both languages; an AI answer
that cites nothing real, adds a number or uses a banned word is never shown; reused answers keep no question text;
the AI is called only with consent and within the per-minute cap; search finds the right law for real questions."""
import pytest

from app.modules.assist import embed, lawmate

needs_model = pytest.mark.skipif(not embed.available(), reason="text model not installed (npm run setup:ai)")


def test_corpus_has_every_section_answer_and_place_in_both_languages():
    ids = lawmate.ids()
    assert len(ids) == len(set(ids)) == 33 + 13 + 3
    for p in lawmate.corpus():
        assert p["refs"] or p["id"] == "faq-apps", p["id"]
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
    monkeypatch.setattr(lawmate, "ask_llm", lambda q, lang, m: {"answerable": True, "answer": "Go to the tribunal.", "ids": ["csa-40"]})
    body = client.post("/api/assist/law", json={"text": "police refused", "lang": "en", "llm": True}).json()
    assert body == {"available": True, "mode": "llm", "ids": ["csa-40"], "answer": "Go to the tribunal.", "answerable": True}


def test_a_failed_ai_answer_falls_back_to_the_sections(client, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    monkeypatch.setattr(lawmate, "ask_llm", lambda *a: None)
    monkeypatch.setattr(lawmate, "search", lambda q: ["csa-40"])
    body = client.post("/api/assist/law", json={"text": "police refused", "lang": "en", "llm": True}).json()
    assert body["mode"] == "search" and body["ids"] == ["csa-40"] and body["answer"] is None


QUESTIONS = [
    ("the police station will not take my complaint", {"faq-police", "csa-40"}),
    ("someone threatens to post my photo unless I pay", {"faq-threat", "csa-25", "pca-8-2"}),
    ("আমার ছবি এআই দিয়ে বানিয়ে ছড়িয়েছে", {"faq-ai", "csa-2", "csa-25"}),
    ("can I get money back for the harm", {"faq-compensation", "csa-30"}),
    ("where can I stay safely", {"faq-safe", "support-shelter"}),
    ("how long will the case take", {"faq-time", "csa-32"}),
    ("can my brother file the case for me", {"faq-helper", "csa-40"}),
    ("do screenshots count as evidence", {"faq-evidence", "ev-65b4", "ev-65b"}),
]
OFF = ["recipe for biryani", "who won the cricket match", "how to learn python"]


@needs_model
def test_search_finds_the_law_for_real_questions_and_mostly_nothing_for_others():
    hits = sum(bool(set(lawmate.search(q) or []) & ok) for q, ok in QUESTIONS)
    assert hits >= len(QUESTIONS) - 1, hits
    assert sum(bool(lawmate.search(q)) for q in OFF) <= 1

