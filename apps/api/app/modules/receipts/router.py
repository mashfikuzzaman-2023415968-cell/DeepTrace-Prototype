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
from app.core.settings import Settings, load_settings

router = APIRouter()


def _secret(request: Request) -> str:
    """The signing secret of this app. A router mounted on a bare app (no `state.settings`) reads the settings."""
    settings = getattr(request.app.state, "settings", None)
    return settings.secret if isinstance(settings, Settings) else load_settings().secret


def _sign(secret: str, sha256: str, server_time: str) -> str:
    """The documented signature: lowercase hex HMAC-SHA-256 over `sha256 + "|" + serverTime`."""
    return hmac.new(secret.encode("utf-8"), f"{sha256}|{server_time}".encode("utf-8"), hashlib.sha256).hexdigest()


@router.post("", response_model=Receipt)
def create_receipt(body: ReceiptRequest, request: Request) -> Receipt:
    """Signs the server's time for one hash. The hash is used and answered, never stored."""
    # The same shape as JavaScript's toISOString(), so the phone can read it back without special cases.
    server_time = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return Receipt(sha256=body.sha256, serverTime=server_time, sig=_sign(_secret(request), body.sha256, server_time))


@router.post("/verify", response_model=VerifyResult)
def verify_receipt(body: Receipt, request: Request) -> VerifyResult:
    """True when the signature is this server's, for exactly this hash and time. Anything else is false, never an error."""
    return VerifyResult(valid=hmac.compare_digest(_sign(_secret(request), body.sha256, body.serverTime), body.sig))
