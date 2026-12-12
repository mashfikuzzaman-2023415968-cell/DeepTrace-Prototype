"""The pretrained manipulation classifier (spec 8.6, proposal 6.0 step 2). In memory only; nothing is written anywhere.

One network serves two jobs: a small head on its features gives the manipulation indicator, and its 768-number CLS
vector is the image embedding that Find copies compares (step 3). The head (`probe.npz` beside this file, made by tools/finetune.py) was
recalibrated on public research datasets (HiDF, CC BY-NC 4.0, non-commercial; 140k Real and Fake Faces); the network
itself is unchanged and no survivor picture is ever used for training. Without the head file the network's own
classifier is used. The heavy packages (torch, transformers, OpenCV) are optional
(`requirements-ai.txt`): without them, or without the model folder, every check answers `cannot_assess` +
`model_unavailable` and the rest of DeepTrace works as before.
"""
import os
import threading
from datetime import datetime, timezone
from pathlib import Path

# Never reach the network for the model: it is read from the local folder or not at all.
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
# A 5 MB PNG can expand to gigabytes (a decompression bomb). OpenCV refuses to decode above this, so decode() returns
# None (unsupported_format). 40 million pixels is above any phone photo; set before cv2 is first imported.
os.environ.setdefault("OPENCV_IO_MAX_IMAGE_PIXELS", "40000000")

MODEL_ID = "prithivMLmods/Deep-Fake-Detector-v2-Model"
LICENCE = "Apache-2.0"
CARD = ("A ViT-Base/16 image classifier, published by its author under Apache-2.0, trained to separate realistic "
        "photographs from synthetic ones; its final step was recalibrated on public research face datasets. Here it gives an indicator only: it cannot tell who made a picture, whether "
        "anyone consented, or what a court will decide. Nothing you check is kept or used for training.")
MODEL_DIR = Path(os.environ.get("DEEPTRACE_MODEL_DIR", Path(__file__).resolve().parents[3] / "models" / "deepfake-v2"))
HEAD = Path(__file__).with_name("probe.npz")  # about 40 KB, so it ships in the repository
SIZE = 224        # the network's input side
MIN_SIDE = 64     # a smaller picture holds too little to say anything (too_small)

# One lock for all model work in this process, shared with the assistant's text model (assist/embed.py): while
# `transformers` loads a model it switches PyTorch's default device for every thread, so no model may compute while
# another loads. It also keeps loading once, and one inference at a time (memory under about 1 GB on the demo laptop).
TORCH_LOCK = threading.RLock()
_load_lock = _lock = TORCH_LOCK
_loaded: tuple | bool | None = None  # (model, torch, index of the manipulation class), False when unavailable


def reset() -> None:
    """Forget the loaded model (tests point MODEL_DIR elsewhere)."""
    global _loaded
    with _load_lock:
        _loaded = None


def available() -> bool:
    """True when the packages and the model folder are present (does not load the model)."""
    try:
        import cv2  # noqa: F401
        import torch  # noqa: F401
        import transformers  # noqa: F401
    except ImportError:
        return False
    return (MODEL_DIR / "model.safetensors").is_file() and (MODEL_DIR / "config.json").is_file()


def _model():
    """Loads the model once (lazily, on the first check); None when it cannot be loaded."""
    global _loaded
    with _load_lock:
        if _loaded is None:
            _loaded = _load()
    return _loaded or None


def _load():
    """The actual load; False when the packages, the folder or the file are missing or broken."""
    try:
        if not available():
            raise FileNotFoundError(MODEL_DIR)
        import torch
        # the submodule, not `transformers`' lazy top level, which is not thread-safe (the assistant loads its model too)
        from transformers.models.vit.modeling_vit import ViTForImageClassification

        m = ViTForImageClassification.from_pretrained(str(MODEL_DIR), local_files_only=True).eval()
        # The labels ("Realism", "Deepfake") are read only to find the right column; they are never shown.
        idx = next(int(i) for i, label in m.config.id2label.items() if "fake" in label.lower())
        return (m, torch, idx, _head())
    except Exception:  # missing packages, folder or a broken file: fail closed to "cannot assess"
        return False


def _head() -> dict | None:
    """The head recalibrated on public deepfake datasets (tools/finetune.py probe; HiDF and 140k Real and Fake
    Faces, never survivor material), when its file is present; else the network's own classifier is used."""
    try:
        import numpy as np
        z = np.load(HEAD)
        return {k: z[k] for k in z.files}
    except Exception:
        return None


def warm() -> None:
    """Load the model now (background thread), so the first check does not wait for it."""
    _model()


def decode(data: bytes):
    """Picture bytes → RGB uint8 array (transparent parts on white, as the phone's pHash draws them); None if undecodable."""
    try:
        import cv2
        import numpy as np
    except ImportError:
        return None
    try:
        img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_UNCHANGED)
    except cv2.error:  # over the pixel cap, or a codec failure: refused, never a server error
        return None
    if img is None or img.size == 0:
        return None
    if img.dtype != np.uint8:  # 16-bit PNG
        img = (img / 257).astype(np.uint8)
    if img.ndim == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    if img.shape[2] == 4:
        alpha = img[:, :, 3:4].astype(np.float32) / 255.0
        img = (img[:, :, :3].astype(np.float32) * alpha + 255.0 * (1.0 - alpha)).astype(np.uint8)
    return cv2.cvtColor(img[:, :, :3], cv2.COLOR_BGR2RGB)


def infer(rgb) -> tuple[float, list[float]]:
    """RGB array → (probability of the manipulation class, 768-number embedding rounded to 4 decimals). Model required."""
    import cv2
    import numpy as np

    m, torch, idx, head = _model()
    x = cv2.resize(rgb, (SIZE, SIZE), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255.0
    x = (x - 0.5) / 0.5  # the preprocessor's mean and std (0.5, 0.5)
    t = torch.from_numpy(np.ascontiguousarray(x.transpose(2, 0, 1)))[None]
    with _lock, torch.inference_mode():
        out = m(pixel_values=t, output_hidden_states=True)
    hs = out.hidden_states
    emb = [round(float(v), 4) for v in hs[-1][0, 0]]  # unchanged by the head, so Find copies keeps its calibration
    if head is None:
        return float(torch.softmax(out.logits, -1)[0, idx]), emb
    f = torch.cat([hs[int(i)][0, 0] for i in head["layers"]] + [hs[-1][0, 1:].mean(0)]).numpy()
    z = (f - head["mu"]) / head["sd"]
    if float(np.abs(z).mean()) > float(head["ood"]):
        return 0.5, emb  # unlike every picture the head was tested on: "cannot assess", never a guess
    return float(1 / (1 + np.exp(-(z @ head["w"] + head["b"])))), emb


def state_for(p: float) -> tuple[str, str | None, str]:
    """The mapping of spec 8.6: probability → (state, band, reason). The band says how clear, never how likely."""
    if p >= 0.85:
        return "indicators_found", "high", "model_indicators"
    if p >= 0.65:
        return "indicators_found", "medium", "model_indicators"
    if p > 0.35:
        return "cannot_assess", None, "model_uncertain"
    if p > 0.15:
        return "no_indicators", "medium", "model_no_indicators"
    return "no_indicators", "high", "model_no_indicators"


def _answer(state: str, band: str | None, reason: str) -> dict:
    return {"state": state, "band": band, "reasons": [reason], "model": {"id": MODEL_ID, "licence": LICENCE},
            "ranAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")}


def assess(data: bytes) -> tuple[dict, list[float] | None]:
    """Picture bytes → (AiAssessment as a dict, embedding or None). Everything stays in this function's memory."""
    if _model() is None:
        return _answer("cannot_assess", None, "model_unavailable"), None
    rgb = decode(data)
    if rgb is None:
        return _answer("cannot_assess", None, "unsupported_format"), None
    if min(rgb.shape[:2]) < MIN_SIDE:
        return _answer("cannot_assess", None, "too_small"), None
    p, emb = infer(rgb)
    return _answer(*state_for(p)), emb
