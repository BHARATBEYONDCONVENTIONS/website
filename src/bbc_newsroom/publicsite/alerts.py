"""Push an alert for each video that has just appeared on the site, through OneSignal.

The key is the site repository's ONESIGNAL_API_KEY secret; without it nothing is sent. The same video never
alerts twice (OneSignal refuses a repeated idempotency key).
"""

import argparse
import json
import os
import sys
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

URL = "https://api.onesignal.com/notifications"
SITE = "https://bharatbeyond.news"
FRESH = timedelta(hours=3)  # an old video entering a list (most watched) is not news
MOST = 3  # per run, so a batch of uploads does not flood the phone


def listed(data: dict) -> dict:
    groups = [data.get("videos", []), *data.get("lists", {}).values()]
    return {v["id"]: v for group in groups for v in group}


def fresh(before: dict, after: dict, now: datetime) -> list:
    """Videos on the site now that were not before and were published just now, oldest first."""
    old = listed(before)
    new = [v for ident, v in listed(after).items()
           if ident not in old and now - datetime.fromisoformat(v["published"]) <= FRESH]
    return sorted(new, key=lambda v: datetime.fromisoformat(v["published"]))[-MOST:]


def message(video: dict, app_id: str) -> dict:
    thumb = video.get("thumb")
    # the video's picture beside the words and, when the alert is opened out, large below them
    picture = {"chrome_web_icon": f"{SITE}/assets/thumbs/{thumb}", "chrome_web_image": f"{SITE}/assets/thumbs/{thumb}"} if thumb else {}
    return {
        **picture,
        "web_push_topic": video["id"],  # otherwise each alert replaces the one before
        "app_id": app_id,
        "target_channel": "push",
        "included_segments": ["Total Users"],
        "headings": {"en": video.get("place") or "ताज़ा वीडियो"},
        "contents": {"en": video["headline"]},
        "url": f"{SITE}/?v={video['id']}",
        "idempotency_key": str(uuid.uuid5(uuid.NAMESPACE_URL, f"{SITE}/?v={video['id']}")),
        "ttl": 6 * 3600,
    }


def post(body: dict, key: str) -> None:
    request = urllib.request.Request(URL, json.dumps(body).encode("utf-8"),
                                     {"Authorization": "Key " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=30) as reply:
        answer = json.load(reply)
    if answer.get("errors"):
        raise ValueError(str(answer["errors"])[:200])


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--site", default="site")
    ap.add_argument("--before", required=True, help="videos.json as it was before this read")
    args = ap.parse_args(argv)
    key = os.environ.get("ONESIGNAL_API_KEY", "").strip()
    if not key:
        print("No alert key set: nothing sent.")
        return 0
    data = Path(args.site) / "data"
    app_id = json.loads((data / "social.json").read_text(encoding="utf-8")).get("onesignalAppId")
    new = fresh(json.loads(Path(args.before).read_text(encoding="utf-8")),
                json.loads((data / "videos.json").read_text(encoding="utf-8")), datetime.now(timezone.utc))
    failed = 0
    for video in new if app_id else []:
        try:
            post(message(video, app_id), key)
            print("alert sent for", video["id"])
        except (OSError, ValueError) as error:
            failed = 1
            print(f"alert failed for {video['id']}: {type(error).__name__} {error}", file=sys.stderr)
    return failed


if __name__ == "__main__":
    raise SystemExit(main())
