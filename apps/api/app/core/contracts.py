"""Pydantic mirrors of the API shapes of spec 4.5 and the matching types of `apps/web/src/core/contracts.ts`.

Every model forbids extra fields, so a stray `image` (or any unknown) field is a 422: nothing unexpected is
ever accepted, let alone stored. Field names are final (camelCase, as in the TypeScript contract).
Rules that need state or the clock (90-day limit, 404, 410, 409) live in the owning module, not here.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

def Hex64(**kw):
    """A SHA-256 (or HMAC) value: 64 lowercase hex characters."""
    return Field(pattern=r"^[0-9a-f]{64}$", **kw)


def PHash(**kw):
    """A 64-bit pHash: 16 lowercase hex characters."""
    return Field(pattern=r"^[0-9a-f]{16}$", **kw)


ISODate = str                                   # new Date().toISOString() on the client

Platform = Literal["facebook", "telegram", "whatsapp", "imo", "instagram", "tiktok", "x", "website", "other"]
Situation = Literal["image_online", "fake_image", "threat_to_share", "money_demand", "helping_someone"]
RegistryLabel = Literal["observed", "survivor_reported", "reported", "officially_verified"]
RuleId = Literal["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10", "R11", "R12", "R13", "R14", "R15", "R16"]


class Strict(BaseModel):
    """Base of every request and response model: unknown fields are an error (spec 4.5)."""

    model_config = ConfigDict(extra="forbid")


class Health(Strict):
    """GET /health."""
    ok: Literal[True]
    version: str


# --- receipts (p1-sara) ---------------------------------------------------------------------------------
class ReceiptRequest(Strict):
    """POST /receipts: only a hash ever reaches the server."""
    sha256: str = Hex64()


class Receipt(Strict):
    """A signed server time for a hash; `sig` = HMAC-SHA-256(secret, sha256 + "|" + serverTime)."""
    sha256: str = Hex64()
    serverTime: ISODate
    sig: str = Hex64()


class VerifyResult(Strict):
    """POST /receipts/verify response (the request is a `Receipt`)."""
    valid: bool


# --- telegram (p2-sara) ---------------------------------------------------------------------------------
class TelegramResolveRequest(Strict):
    """POST /telegram/resolve: one public post link, nothing else."""
    url: str = Field(pattern=r"^https://t\.me/[A-Za-z0-9_]{4,32}/\d+$")


class TelegramPost(Strict):
    """A fixture post. `simulated` is always true: the channels are fictional."""
    channel: str
    post: int
    postedAt: ISODate
    views: int
    forwardedFrom: str | None = None
    phash: str = PHash()
    simulated: Literal[True] = True


class TelegramRelatedRequest(Strict):
    """POST /telegram/related: case-anchored, only these hashes and only these channels."""
    phashes: list[str] = Field(min_length=1)
    channels: list[str] = Field(min_length=1)


# --- monitoring (p2-salwa) ------------------------------------------------------------------------------
MonitoringSource = Literal["link_watch", "simulated_public_feed"]


class WatchRequest(Strict):
    """POST /monitoring/watch: hashes only, never pixels."""
    phashes: list[str] = Field(min_length=1)
    sources: list[MonitoringSource] = Field(min_length=1)
    until: ISODate


class WatchResponse(Strict):
    """Id of the server-side watchlist; DELETE it to stop monitoring."""
    watchId: str


class MonitoringAlert(Strict):
    """GET /monitoring/alerts item."""
    id: str
    foundAt: ISODate
    url: str
    channel: str | None = None
    similarity: Literal["likely_same", "possibly_same"]
    phash: str = PHash()
    simulated: Literal[True] = True


class LinkWatchRequest(Strict):
    """POST /monitoring/linkwatch."""
    urls: list[str] = Field(min_length=1, max_length=50)


class LinkWatchResult(Strict):
    """Whether one case URL is still live (status only, nothing downloaded)."""
    url: str
    status: Literal["live", "removed", "unknown"]
    checkedAt: ISODate
    simulated: Literal[True] = True


# --- referral (p3-sara) ---------------------------------------------------------------------------------
class EvidenceContext(Strict):
    """Where and when the survivor saw an item (contracts.ts EvidenceContext)."""
    url: str | None = None
    platform: Platform | None = None
    account: str | None = None
    firstSeenAt: ISODate | None = None
    caption: str | None = None
    note: str | None = None


class PackEvidence(Strict):
    """One evidence line of a pack summary: hashes and context, never a blob or pixels."""
    sha256: str | None = Hex64(default=None)
    phash: str | None = PHash(default=None)
    sealedAt: ISODate
    context: EvidenceContext


class PackRegistry(Strict):
    """One registry line of a pack summary, always with its single label."""
    label: RegistryLabel
    platform: Platform
    username: str | None = None
    postUrl: str | None = None


class PackSummary(Strict):
    """What a partner may ever receive (contracts.ts PackSummary)."""
    caseCode: str
    situations: list[Situation]
    firedRules: list[RuleId]
    evidence: list[PackEvidence]
    registry: list[PackRegistry]
    signalsIncluded: bool


class HandoverCreate(Strict):
    """POST /referral/handovers."""
    caseCode: str
    recipient: Literal["pcsw", "nlaso", "university_committee", "ngo"]
    summary: PackSummary
    expiresInHours: Literal[24, 48, 72]


class HandoverCreated(Strict):
    """POST /referral/handovers response: the one-time, expiring link."""
    id: str
    token: str
    expiresAt: ISODate


class AckRequest(Strict):
    """POST /referral/partner/handovers/{id}/ack."""
    by: str
    note: str


class Ack(Strict):
    """A partner acknowledgement; simulated in the prototype."""
    at: ISODate
    by: str
    note: str
    simulated: Literal[True] = True


class HandoverStatus(Strict):
    """GET /referral/handovers/{id} (the survivor polls)."""
    status: str
    ack: Ack | None = None


# --- outcomes and stats (p3-sara, p3-salwa) ------------------------------------------------------------
Outcome = Literal["removed", "complaint_registered", "referred", "closed_by_survivor", "no_response"]


class OutcomeRow(Strict):
    """Content-free outcome row (FR-10.2)."""
    caseType: Situation
    outcome: Outcome
    institution: str
    week: str


class StatsRow(Strict):
    """One group of GET /stats/anonymised; groups with n under 10 are never returned."""
    caseType: Situation
    outcome: Outcome
    n: int = Field(ge=10)
