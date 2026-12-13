"""Simulated platform data (spec 7.8, 17.2): fictional Telegram channels, a fictional Facebook Page and a fictional image
repository. Every record is SIMULATED and its link uses a reserved `.test` name, so nothing points at a real account.

`image` names a synthetic picture from images.py; fingerprints are computed from it at scan time (nothing hardcoded).
`status` is what the fictional platform reports now: accessible | not_found | removed_by_platform. The last one stands
for a documented platform removal signal (spec 12.5): it is the ONLY input that yields "Removal confirmed".
"""
TG = "https://telegram-sim.test"
FB = "https://facebook-sim.test"
REPO = "https://images-sim.test"

ITEMS: dict[str, list[dict]] = {
    "demo-tg-alpha": [
        {"id": "demo_alpha_channel/101", "url": f"{TG}/demo_alpha_channel/101", "container": "demo_alpha_channel",
         "published_at": "2026-11-25T08:00:00Z", "image": "exact", "status": "accessible", "title": "Post 101"},
        {"id": "demo_alpha_channel/102", "url": f"{TG}/demo_alpha_channel/102", "container": "demo_alpha_channel",
         "published_at": "2026-11-26T09:00:00Z", "image": "negative_a", "status": "accessible", "title": "Post 102"},
    ],
    "demo-tg-beta": [
        {"id": "demo_beta_repost/77", "url": f"{TG}/demo_beta_repost/77", "container": "demo_beta_repost",
         "published_at": "2026-11-25T10:30:00Z", "image": "compressed", "status": "accessible", "title": "Post 77",
         "forwarded_from": f"{TG}/demo_alpha_channel/101"},
        {"id": "demo_beta_repost/78", "url": f"{TG}/demo_beta_repost/78", "container": "demo_beta_repost",
         "published_at": "2026-11-27T11:00:00Z", "image": "crop", "status": "accessible", "title": "Post 78"},
        {"id": "demo_beta_repost/79", "url": f"{TG}/demo_beta_repost/79", "container": "demo_beta_repost",
         "published_at": "2026-11-28T11:00:00Z", "image": "negative_b", "status": "accessible", "title": "Post 79"},
    ],
    "demo-fb-page-one": [
        {"id": "demo.page.one/9001", "url": f"{FB}/demo.page.one/posts/9001", "container": "Demo Page One",
         "published_at": "2026-11-26T15:00:00Z", "image": "recolour", "status": "accessible", "title": "Page post 9001"},
        {"id": "demo.page.one/9002", "url": f"{FB}/demo.page.one/posts/9002", "container": "Demo Page One",
         "published_at": "2026-11-28T16:00:00Z", "image": "watermark", "status": "accessible", "title": "Page post 9002"},
        {"id": "demo.page.one/9003", "url": f"{FB}/demo.page.one/posts/9003", "container": "Demo Page One",
         "published_at": "2026-11-24T20:00:00Z", "image": "exact", "status": "removed_by_platform", "title": "Page post 9003"},
    ],
    "demo-image-repo": [
        {"id": "repo/img-5", "url": f"{REPO}/gallery/img-5", "container": "Demo Image Repository",
         "published_at": "2026-11-30T13:00:00Z", "image": "resized", "status": "accessible", "title": "Image 5"},
        {"id": "repo/img-6", "url": f"{REPO}/gallery/img-6", "container": "Demo Image Repository",
         "published_at": "2026-12-01T13:00:00Z", "image": "negative_b", "status": "accessible", "title": "Image 6"},
    ],
}


def find(source_id: str, item_id: str) -> dict | None:
    return next((i for i in ITEMS.get(source_id, []) if i["id"] == item_id), None)
