"""Meaning-based search over the verified answers (proposal 6.0 step 5): multilingual-e5-small (MIT, 118M parameters,
about 100 languages including Bangla), read from the local folder only. In memory; a question is never stored.
Without torch/transformers or the folder, `available()` is False and the app keeps its keyword search.
"""
import json
import logging
import os
import threading
from pathlib import Path

from app.modules.analysis.model import TORCH_LOCK as _lock  # shared: see its comment (loading moves the default device)

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

MODEL_ID = "intfloat/multilingual-e5-small"
ROOT = Path(__file__).resolve().parents[5]
MODEL_DIR = Path(os.environ.get("DEEPTRACE_TEXT_MODEL_DIR", ROOT / "apps/api/models/e5-small"))
KB = ROOT / "apps/web/src/modules/assist/data/kb.json"  # the one verified knowledge base, shared with the app

_loaded: tuple | bool | None = None


def available() -> bool:
    """True when the packages and the model folder are present (does not load anything)."""
    try:
        import torch  # noqa: F401
        import transformers  # noqa: F401
    except ImportError:
        return False
    return (MODEL_DIR / "model.safetensors").is_file() and (MODEL_DIR / "tokenizer.json").is_file()


def _model():
    global _loaded
    with _lock:
        if _loaded is None:
            try:
                import torch
                # the submodules, not `transformers`' lazy top level, which is not thread-safe (the AI check loads too)
                from transformers.models.auto.modeling_auto import AutoModel
                from transformers.models.auto.tokenization_auto import AutoTokenizer
                if not available():
                    raise FileNotFoundError(MODEL_DIR)
                tok = AutoTokenizer.from_pretrained(str(MODEL_DIR), local_files_only=True)
                m = AutoModel.from_pretrained(str(MODEL_DIR), local_files_only=True).eval()
                _loaded = (tok, m, torch)
            except Exception:  # fail closed: the app falls back to keywords
                logging.getLogger(__name__).exception("text model did not load")
                _loaded = False if not available() else None  # missing files stay off; a one-off error is retried
    return _loaded or None


def encode(texts: list[str]):
    """Unit-length mean-pooled vectors (the e5 recipe); None when the model cannot load."""
    got = _model()
    if not got:
        return None
    tok, m, torch = got
    with _lock, torch.inference_mode():
        b = tok(texts, padding=True, truncation=True, max_length=256, return_tensors="pt")
        h = m(**b).last_hidden_state
        mask = b["attention_mask"].unsqueeze(-1).float()
        v = (h * mask).sum(1) / mask.sum(1)
        return torch.nn.functional.normalize(v, dim=-1)


def entries() -> list[dict]:
    """The verified answers, read once."""
    return json.loads(KB.read_text(encoding="utf-8"))["entries"]


def _rows(e: dict) -> list[str]:
    """An entry's rows: its text in both languages (so a Bangla question finds it and back), and its example
    questions (`asks`), compared question to question, as e5 recommends for symmetric matching."""
    text = [f"passage: {e['title'][lang]}. {' '.join(e['steps'][lang])} {' '.join(e['tags'])}" for lang in ("bn", "en")]
    return text + [f"query: {a}" for a in e.get("asks", [])]


_index_lock = threading.Lock()  # the warm-up thread and a first question never build the index twice
_built = None


def _index():
    """(the entry id of each row, the row vectors), built once (a few seconds on a laptop); None while unavailable."""
    global _built
    with _index_lock:
        if _built is None:
            owner, texts = [], []
            for e in entries():
                rows = _rows(e)
                owner += [e["id"]] * len(rows)
                texts += rows
            vecs = encode(texts)
            _built = (owner, vecs) if vecs is not None else None  # a failure is not kept: the next question retries
        return _built


def scores(question: str) -> dict[str, float] | None:
    """Each entry's best cosine with the question, minus the question's mean over all entries. Subtracting the mean
    matters: an off-topic question is about as close to every entry, so only a clear lead counts."""
    idx = _index()
    q = encode([f"query: {question}"])
    if idx is None or q is None:
        return None
    owner, vecs = idx
    sims = (vecs @ q[0]).tolist()
    best: dict[str, float] = {}
    for i, s in zip(owner, sims):
        best[i] = max(best.get(i, -1.0), s)
    mean = sum(best.values()) / len(best)
    return {i: round(s - mean, 4) for i, s in best.items()}


def rank(question: str, k: int = 5) -> list[tuple[str, float]] | None:
    """The k entries with the clearest lead, best first; None when the model cannot load."""
    sc = scores(question)
    return None if sc is None else sorted(sc.items(), key=lambda x: -x[1])[:k]
