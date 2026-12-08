"""Routes of `receipts` (p1-sara, spec 4.5): the server's clock time for one hash.

Only a SHA-256 ever arrives. `sig` = HMAC-SHA-256(secret, sha256 + "|" + serverTime), so a receipt is checked by its
signature: the server keeps no table and no hash (proposal 6.3: the receipt is the "second witness" for the time,
because a device clock can be wrong).
"""
import hashlib
import hmac
from datetime import datetime, timezone

from fastapi import APIRouter, Request

from app.core.contracts import Receipt, ReceiptRequest, VerifyResult

router = APIRouter()


def _sign(request: Request, sha256: str, server_time: str) -> str:
    """The documented signature: lowercase hex HMAC-SHA-256 over `sha256 + "|" + serverTime`, with the app's secret."""
    secret = request.app.state.settings.secret  # set by create_app(), as core/db.py reads it
    return hmac.new(secret.encode("utf-8"), f"{sha256}|{server_time}".encode("utf-8"), hashlib.sha256).hexdigest()


@router.post("", response_model=Receipt)
def create_receipt(body: ReceiptRequest, request: Request) -> Receipt:
    """Signs the server's time for one hash. The hash is used and answered, never stored."""
    # The same shape as JavaScript's toISOString(), so the phone can read it back without special cases.
    server_time = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return Receipt(sha256=body.sha256, serverTime=server_time, sig=_sign(request, body.sha256, server_time))


@router.post("/verify", response_model=VerifyResult)
def verify_receipt(body: Receipt, request: Request) -> VerifyResult:
    """True when the signature is this server's, for exactly this hash and time. Anything else is false, never an error."""
    # Bytes, not str: compare_digest raises on a non-ASCII str. The contract already allows only hex in `sig`; this
    # keeps the promise above true here, whatever the model checks.
    expected = _sign(request, body.sha256, body.serverTime).encode()
    return VerifyResult(valid=hmac.compare_digest(expected, body.sig.encode("utf-8")))
