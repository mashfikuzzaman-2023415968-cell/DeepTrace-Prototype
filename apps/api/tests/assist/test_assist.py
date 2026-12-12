"""T-ASSIST-SEM: meaning-based search finds the verified answer for paraphrased questions in Bangla and English,
and says nothing for off-topic ones; the LLM may only pick among candidates; nothing works without the model."""
import json
from pathlib import Path

import pytest

from app.modules.assist import embed, router as assist_router

ITEMS = json.loads((Path(__file__).parent / "questions.json").read_text(encoding="utf-8"))["items"]
needs_model = pytest.mark.skipif(not embed.available(), reason="text model not installed (npm run setup:ai)")


@needs_model
def test_paraphrases_find_the_verified_answer(client):
    on = [it for it in ITEMS if it["ok"]]
    top1 = top3 = 0
    for it in on:
        got = [e["id"] for e in client.post("/api/assist/rank", json={"text": it["q"]}).json()["entries"]]
        top1 += bool(got) and got[0] in it["ok"]
        top3 += bool(set(got) & set(it["ok"]))
    assert top1 / len(on) >= 0.85 and top3 / len(on) >= 0.9, (top1, top3, len(on))


@needs_model
def test_off_topic_mostly_gets_no_answer(client):
    off = [it for it in ITEMS if not it["ok"]]
    answered = sum(bool(client.post("/api/assist/rank", json={"text": it["q"]}).json()["entries"]) for it in off)
    assert answered <= 1, answered


@needs_model
def test_llm_can_only_choose_candidates(client, monkeypatch):
    monkeypatch.setattr(assist_router, "_llm_choose", lambda q, c, client="": [i for i in ["made-up", c[1]] if i in c])
    body = client.post("/api/assist/rank", json={"text": "how do I tell my parents", "llm": True}).json()
    assert body["llm"] is True and [e["id"] for e in body["entries"]] != ["made-up"]
    assert all(e["id"] in {x["id"] for x in embed.entries()} for e in body["entries"])


def test_llm_without_consent_is_never_called(client, monkeypatch):
    monkeypatch.setattr(assist_router, "_llm_choose", lambda *a: pytest.fail("LLM called without consent"))
    client.post("/api/assist/rank", json={"text": "hello"})


def test_without_model_it_says_unavailable(client, monkeypatch):
    monkeypatch.setattr(embed, "rank", lambda q, k=5: None)
    assert client.post("/api/assist/rank", json={"text": "hello"}).json() == {"available": False, "llm": False, "entries": []}


def test_rejects_long_or_extra_fields(client):
    assert client.post("/api/assist/rank", json={"text": "x" * 501}).status_code == 422
    assert client.post("/api/assist/rank", json={"text": "hi", "case": 1}).status_code == 422
