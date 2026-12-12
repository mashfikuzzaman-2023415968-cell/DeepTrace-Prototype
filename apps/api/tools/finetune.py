"""Test and fine-tune the manipulation classifier on a public face-swap dataset (HiDF subset, CC BY-NC 4.0).

Never survivor material: only the public dataset fetched by tools/hidf_subset.py. Nothing here runs in the app.
Every image is first normalised the same way (resized to 512 px, re-encoded as JPEG quality 90), because HiDF's
real images mix PNG and JPEG while its fakes are all JPEG: without this a model can learn the file format.

  python tools/finetune.py eval  DATA [MODEL_DIR] [--all]  held-out AUC, accuracy and the app's states (--all: every image)
  python tools/finetune.py train DATA[,DATA2] OUT_DIR [--blocks N]  fine-tune the last N blocks + head (0 = head only)
The split is fixed: a seeded 80/20 per class, so eval always uses images the training never saw.
"""
import argparse
import io
import random
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.modules.analysis import model as app_model  # noqa: E402  the app's own preprocessing and state mapping


def normalise(path: Path, q: int = 90) -> np.ndarray:
    im = Image.open(path).convert("RGB")
    im.thumbnail((512, 512))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=q)
    return app_model.decode(buf.getvalue())


def split(data: Path, seed: int = 7):
    train, test = [], []
    per = min(len(list((data / n).glob("*"))) for n in ("real", "fake"))  # balanced: the larger class is cut
    for label, name in ((0, "real"), (1, "fake")):
        files = sorted((data / name).glob("*"))
        random.Random(seed).shuffle(files)
        files = files[:per]
        cut = int(len(files) * 0.8)
        train += [(f, label) for f in files[:cut]]
        test += [(f, label) for f in files[cut:]]
    return train, test


def tensor(rgb: np.ndarray) -> torch.Tensor:
    import cv2
    x = cv2.resize(rgb, (app_model.SIZE, app_model.SIZE), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255.0
    return torch.from_numpy(np.ascontiguousarray(((x - 0.5) / 0.5).transpose(2, 0, 1)))


def auc(y, p):
    pos, neg = [s for s, t in zip(p, y) if t], [s for s, t in zip(p, y) if not t]
    return sum((a > b) + 0.5 * (a == b) for a in pos for b in neg) / (len(pos) * len(neg))


def evaluate(data: Path, model_dir: Path | None, everything: bool = False):
    if model_dir:
        app_model.MODEL_DIR = model_dir
        app_model.reset()
    tr, test = split(data)
    test = tr + test if everything else test  # --all: a dataset never used for training
    ys, ps, states = [], [], {}
    for f, y in test:
        p, _ = app_model.infer(normalise(f))
        ys.append(y); ps.append(p)
        s = app_model.state_for(p)[0]
        states.setdefault(("real", "fake")[y], {}).setdefault(s, 0)
        states[("real", "fake")[y]][s] += 1
    acc = sum((p >= 0.5) == bool(y) for p, y in zip(ps, ys)) / len(ys)
    print(f"model={app_model.MODEL_DIR.name} n={len(ys)} AUC={auc(ys, ps):.3f} acc@0.5={acc:.3f}")
    for k, v in states.items():
        print(f"  {k}: {v}")
    return ys, ps


def train(data: Path, out: Path, blocks: int, epochs: int = 3, lr: float = 3e-5, bs: int = 8):
    from transformers import ViTForImageClassification
    torch.manual_seed(0)
    m = ViTForImageClassification.from_pretrained(str(app_model.MODEL_DIR), local_files_only=True)
    fake_idx = next(int(i) for i, l in m.config.id2label.items() if "fake" in l.lower())
    for p in m.parameters():
        p.requires_grad = False
    trainable = [m.classifier, m.vit.layernorm] + list(m.vit.encoder.layer[len(m.vit.encoder.layer) - blocks:])
    for mod in trainable:
        for p in mod.parameters():
            p.requires_grad = True
    opt = torch.optim.AdamW([p for p in m.parameters() if p.requires_grad], lr=lr, weight_decay=0.01)
    tr = [x for d in str(data).split(",") for x in split(Path(d))[0]]  # several datasets: comma-separated
    rng = random.Random(1)
    for ep in range(epochs):
        rng.shuffle(tr)
        m.train()
        total = 0.0
        for i in range(0, len(tr), bs):
            batch = tr[i:i + bs]
            # augmentation: a random JPEG quality and a random flip, so the head learns the manipulation, not a codec
            xs = []
            for f, _ in batch:
                x = tensor(normalise(f, q=rng.randint(60, 95)))
                xs.append(torch.flip(x, dims=[2]) if rng.random() < 0.5 else x)
            y = torch.tensor([fake_idx if lab else 1 - fake_idx for _, lab in batch])
            loss = torch.nn.functional.cross_entropy(m(pixel_values=torch.stack(xs)).logits, y)
            opt.zero_grad(); loss.backward(); opt.step()
            total += float(loss) * len(batch)
            if (i // bs) % 10 == 0:
                print(f"epoch {ep + 1} step {i // bs} loss {float(loss):.3f}", flush=True)
        print(f"epoch {ep + 1} mean loss {total / len(tr):.3f}", flush=True)
    m.eval()
    out.mkdir(parents=True, exist_ok=True)
    m.save_pretrained(str(out), safe_serialization=True)
    print("saved", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["eval", "train"])
    ap.add_argument("data", type=Path)
    ap.add_argument("out", type=Path, nargs="?")
    ap.add_argument("--blocks", type=int, default=2)
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    if a.cmd == "eval":
        evaluate(a.data, a.out, a.all)
    else:
        train(a.data, a.out, a.blocks, a.epochs)
