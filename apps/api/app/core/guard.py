"""The zero-image guard (spec 4.5, NFR-1, PCA s.4): the API accepts JSON bodies of at most 64 KB and nothing else.

Pure ASGI on purpose: it decides before any framework code parses the body, and it counts the real bytes as
they stream in, so a client cannot get round it by lying in Content-Length or by using chunked encoding.
Never weaken it.
"""
import json

MAX_BODY = 65_536  # bytes; spec 4.5


def _is_json(content_type: str) -> bool:
    # "application/json; charset=utf-8" is fine; "application/json-patch" or "image/png" are not.
    return content_type.split(";", 1)[0].strip().lower() == "application/json"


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
        if any(names.count(h) > 1 for h in ("content-type", "content-length", "transfer-encoding")):
            return await _reject(send, 415, "Repeated content headers")
        headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope["headers"]}
        content_type = headers.get("content-type", "")
        declared = headers.get("content-length", "")
        has_body = "transfer-encoding" in headers or (declared.strip() not in ("", "0"))

        # 1. Type first, before reading a single byte: an image is refused unread.
        if has_body and not _is_json(content_type):
            return await _reject(send, 415, "JSON only")
        # 2. An honest Content-Length that is too big is refused unread too.
        if declared.strip().isdigit() and int(declared) > MAX_BODY:
            return await _reject(send, 413, "Body over 64 KB")

        # 3. Count the real bytes while streaming; stop at the first byte over the limit.
        chunks, size = [], 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            chunk = message.get("body", b"")
            size += len(chunk)
            if size > MAX_BODY:
                return await _reject(send, 413, "Body over 64 KB")
            chunks.append(chunk)
            if not message.get("more_body", False):
                break
        # 4. Bytes that arrived without any declared body still have to be JSON.
        if size and not _is_json(content_type):
            return await _reject(send, 415, "JSON only")

        # 5. Hand the buffered body (at most 64 KB) to the app exactly once, then the real receive (disconnects).
        replayed = False

        async def replay():
            nonlocal replayed
            if not replayed:
                replayed = True
                return {"type": "http.request", "body": b"".join(chunks), "more_body": False}
            return await receive()

        await self.app(scope, replay, send)
