"""Fetch a small labelled test subset of a Hugging Face image dataset through the datasets-server rows API
(no full download). Usage: python -I tools/hf_rows_subset.py DATASET SPLIT OUT_DIR N_PER_CLASS
Writes OUT_DIR/{real,fake}/<offset>.<ext>; label 0 = real, 1 = fake (as in TheKernel01/140k-Real-and-Fake-Faces)."""
import json, random, sys, time, urllib.parse, urllib.request
from pathlib import Path

API = "https://datasets-server.huggingface.co/rows?dataset={}&config=default&split={}&offset={}&length=100"


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except OSError:
            time.sleep(2 * (i + 1))
    raise OSError(url)


def main(ds, split, out: Path, n: int):
    have = {0: 0, 1: 0}
    offsets = list(range(0, 10000, 100))
    random.Random(7).shuffle(offsets)
    for off in offsets:
        if min(have.values()) >= n: break
        rows = json.loads(get(API.format(urllib.parse.quote(ds, safe=""), split, off)))["rows"]
        for r in rows:
            lab = int(r["row"]["label"])
            if have[lab] >= n: continue
            src = r["row"]["image"]["src"]
            ext = Path(urllib.parse.urlparse(src).path).suffix or ".jpg"
            d = out / ("real", "fake")[lab]; d.mkdir(parents=True, exist_ok=True)
            (d / f"{r['row_idx']}{ext}").write_bytes(get(src))
            have[lab] += 1
        print(have, flush=True)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], Path(sys.argv[3]), int(sys.argv[4]))
