"""The zero-image guard (spec 4.5, NFR-1, PCA s.4): the API accepts JSON bodies of at most 64 KB and nothing else.

Pure ASGI on purpose: it decides before any framework code parses the body, and it counts the real bytes as
they stream in, so a client cannot get round it by lying in Content-Length or by using chunked encoding.
Never weaken it.

CP-14 makes exactly ONE exception (spec 4.5): `POST /api/analysis/image` may carry an image (JPEG, PNG or WebP) of at
most 5,000,000 bytes, and only with the header `X-DeepTrace-Consent: analyse-in-memory` (428 without it). The bytes
are counted while streaming just like JSON, and the analysis module keeps nothing. Every other path is unchanged.

CP-15 adds a second image path with its OWN consent value: `POST /api/trace/web` (search the open web for copies)
needs `X-DeepTrace-Consent: search-the-web`, because there the picture is sent on to a search provider. The consent
for one path never opens the other.
"""
import json

MAX_BODY = 65_536  # bytes; spec 4.5
IMAGE_PATH = "/api/analysis/image"  # the binary exception of CP-14
WEB_SEARCH_PATH = "/api/trace/web"  # CP-15
WEB_SEARCH_CONSENT = "search-the-web"
IMAGE_MAX = 5_000_000
IMAGE_TYPES = ("image/jpeg", "image/png", "image/webp")
CONSENT_HEADER = "x-deeptrace-consent"
CONSENT_VALUE = "analyse-in-memory"


def _is_json(content_type: str) -> bool:
    # "application/json; charset=utf-8" is fine; "application/json-patch" or "image/png" are not.
    return content_type.split(";", 1)[0].strip().lower() == "application/json"


def _is_image(content_type: str) -> bool:
    """Only the three picture types the AI check reads; never multipart or octet-stream."""
    return content_type.split(";", 1)[0].strip().lower() in IMAGE_TYPES


async def _reject(send, status: int, detail: str) -> None:
    body = json.dumps({"detail": detail}).encode()
    await send({"type": "http.response.start", "status": status,
                "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
    await send({"type": "http.response.body", "body": body})


class BodyGuard:
    """ASGI middleware: 415 for any body that is not JSON, 413 for any body over 64 KB. Body-less requests pass."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":  # lifespan (and websockets, which we do not serve) pass untouched
            return await self.app(scope, receive, send)

        # A repeated framing header is refused outright: the guard and the framework could each read a different
        # copy (Starlette reads the first), so "image/png" + "application/json" would otherwise slip through.
        names = [k.decode("latin-1").lower() for k, _ in scope["headers"]]
        if any(names.count(h) > 1 for h in ("content-type", "content-length", "transfer-encoding", CONSENT_HEADER)):
            return await _reject(send, 415, "Repeated content headers")
        headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope["headers"]}
        content_type = headers.get("content-type", "")
        declared = headers.get("content-length", "")
        has_body = "transfer-encoding" in headers or (declared.strip() not in ("", "0"))

        # 0. The one exception (CP-14): exact path and method, and the person's consent, or nothing is read.
        consent = {IMAGE_PATH: CONSENT_VALUE, WEB_SEARCH_PATH: WEB_SEARCH_CONSENT}.get(scope["path"])
        image = scope["method"] == "POST" and consent is not None
        if image and headers.get(CONSENT_HEADER, "") != consent:
            return await _reject(send, 428, "Consent header required")
        allowed, limit, too_big = (_is_image, IMAGE_MAX, "Image over 5 MB") if image else (_is_json, MAX_BODY, "Body over 64 KB")
        refused = "JPEG, PNG or WebP only" if image else "JSON only"

        # 1. Type first, before reading a single byte: an image is refused unread.
        if has_body and not allowed(content_type):
            return await _reject(send, 415, refused)
        # 2. An honest Content-Length that is too big is refused unread too.
        if declared.strip().isdigit() and int(declared) > limit:
            return await _reject(send, 413, too_big)

        # 3. Count the real bytes while streaming; stop at the first byte over the limit.
        chunks, size = [], 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            chunk = message.get("body", b"")
            size += len(chunk)
            if size > limit:
                return await _reject(send, 413, too_big)
            chunks.append(chunk)
            if not message.get("more_body", False):
                break
        # 4. Bytes that arrived without any declared body still have to be JSON.
        if size and not allowed(content_type):
            return await _reject(send, 415, refused)

        # 5. Hand the buffered body (at most 64 KB, or 5 MB on the image path) to the app exactly once, then the real receive (disconnects).
        replayed = False

        async def replay():
            nonlocal replayed
            if not replayed:
                replayed = True
                return {"type": "http.request", "body": b"".join(chunks), "more_body": False}
            return await receive()

        await self.app(scope, replay, send)
