"""Fetch a small, reproducible subset of HiDF (KDD 2025, CC BY-NC 4.0, zenodo.org/records/16140829) without the
40 GB download: zipfile reads the central directory and each chosen member through HTTP range requests.
Usage: python -I tools/hidf_subset.py OUT_DIR N_PER_CLASS   (writes OUT_DIR/{real,fake}/*.jpg; nothing is committed)."""
import http.client, io, random, sys, threading, time, urllib.request, zipfile
from pathlib import Path

BASE = "https://zenodo.org/api/records/16140829/files/{}/content"


class HttpRange(io.RawIOBase):
    """A read-only, seekable file over HTTP range requests (just enough for zipfile)."""
    def __init__(self, url):
        self.url, self.pos = url, 0
        with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": "bytes=0-0"})) as r:
            self.size = int(r.headers["Content-Range"].split("/")[1])
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos
    def seek(self, off, whence=0):
        self.pos = {0: off, 1: self.pos + off, 2: self.size + off}[whence]
        return self.pos
    def read(self, n=-1):
        end = self.size if n is None or n < 0 else min(self.size, self.pos + n)
        if end <= self.pos: return b""
        req = urllib.request.Request(self.url, headers={"Range": f"bytes={self.pos}-{end - 1}"})
        for attempt in range(8):  # Zenodo sometimes cuts a response short, or asks us to slow down (429): wait, ask again
            try:
                with urllib.request.urlopen(req, timeout=60) as r: data = r.read()
                break
            except (http.client.IncompleteRead, OSError) as e:
                if attempt == 7: raise
                wait = int(getattr(e, "headers", {}).get("Retry-After", 0) or 0) if getattr(e, "code", 0) == 429 else 0
                time.sleep(max(wait, 5 * (attempt + 1)))
        self.pos += len(data)
        return data
    def readinto(self, b):
        d = self.read(len(b)); b[:len(d)] = d; return len(d)


def main(out: Path, n: int, seed: int = 7, workers: int = 2):
    from concurrent.futures import ThreadPoolExecutor
    for label, name in (("fake", "Fake-img.zip"), ("real", "Real-img.zip")):
        url = BASE.format(name)
        names = sorted(i for i in zipfile.ZipFile(io.BufferedReader(HttpRange(url), 1 << 16)).namelist()
                       if i.lower().endswith((".jpg", ".jpeg", ".png")))
        random.Random(seed).shuffle(names)  # a fixed order: re-running continues where it stopped
        d = out / label; d.mkdir(parents=True, exist_ok=True)
        todo = [m for m in names if not (d / Path(m).name).exists()][:max(0, n - len(list(d.iterdir())))]

        local = threading.local()  # one reader per thread: the range reader keeps a position, so it is never shared

        def fetch(m):
            if not hasattr(local, "z"):
                local.z = zipfile.ZipFile(io.BufferedReader(HttpRange(url), 1 << 16))
            (d / Path(m).name).write_bytes(local.z.read(m))
        with ThreadPoolExecutor(workers) as ex:
            for k, _ in enumerate(ex.map(fetch, todo)):
                if k % 25 == 0: print(label, k, len(todo), flush=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]), int(sys.argv[2]))
