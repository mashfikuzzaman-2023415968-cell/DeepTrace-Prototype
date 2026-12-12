"""npm run setup:ai (CP-14): installs the optional AI packages and downloads the pretrained model once.

The model is prithivMLmods/Deep-Fake-Detector-v2-Model (Apache-2.0), a ViT-Base/16 image classifier. Its three
files go to apps/api/models/deepfake-v2/ (git-ignored) and are checked against the SHA-256 values below, so the demo
laptop runs exactly the files the model card describes. Nothing is trained; nothing is uploaded.
"""
import hashlib
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "apps/api/models/deepfake-v2"
BASE = "https://huggingface.co/prithivMLmods/Deep-Fake-Detector-v2-Model/resolve/main/"
FILES = {
    "config.json": "b2a87a8b9c4fedab5ba35c3cd4cb3b3ba927c595c356a4897c7bd7713ea25565",
    "preprocessor_config.json": "445c77049d082004aa07593344d5e1f521f1198228bf586196f70ce7ae021414",
    "model.safetensors": "88ac0939285009e3700cfc9b9a0912b14b092d200ef0df86efe4f2cf190ea4de",
}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    subprocess.run([sys.executable, "-m", "pip", "install", "-r", str(ROOT / "apps/api/requirements-ai.txt")], check=True)
    DEST.mkdir(parents=True, exist_ok=True)
    for name, want in FILES.items():
        path = DEST / name
        if path.exists() and sha256(path) == want:
            print(f"ok      {name}")
            continue
        print(f"fetch   {name}")
        urllib.request.urlretrieve(BASE + name, path)  # the model host only; no user data is sent
        if sha256(path) != want:
            path.unlink()
            sys.exit(f"{name}: checksum mismatch; file removed")
        print(f"ok      {name}")
    print("AI layer ready: the API now runs the AI check (restart it).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
