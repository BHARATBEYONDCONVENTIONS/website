"""The newsroom's own latest videos for the public site, with their pictures saved next to it.

YouTube's public feed holds only the channel's newest 15, so earlier imports are kept for KEEP_DAYS.
Playlists named in social.json (other programmes) are read from their public playlist page.
A channel named under shortsFeeds also feeds its new Shorts into the list of the same name, from its public
feed, for when the playlist page cannot be read or a Short has not been added to the playlist.
    python -m bbc_newsroom.publicsite.videos --site site
"""
import argparse
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

from bbc_newsroom.publicsite import build

from .build import write

FEED = "https://www.youtube.com/feeds/videos.xml?channel_id="
THUMB = "https://i.ytimg.com/vi/{id}/{size}.jpg"
SIZES = ("maxresdefault", "sddefault", "hqdefault")
KEEP_DAYS = 14
NS = {"a": "http://www.w3.org/2005/Atom", "y": "http://www.youtube.com/xml/schemas/2015",
      "m": "http://search.yahoo.com/mrss/"}
VIDEO_ID = re.compile(r"[\w-]{11}")


PLAYLIST = "https://www.youtube.com/playlist?list="
WATCH = "https://www.youtube.com/watch?v="
SHOW = {"deep": 100, "goldybana": 100, "khabarmach": 12, "ground": 6, "rajdhani": 6}
OWN_SECTION = ("ground", "rajdhani")  # their videos have a section each, so they stay out of the news  # newest items shown from each playlist
# "Most watched" is for programmes, not news: a title needs one of these words, or the video is an explainer.
PROGRAMME = re.compile(r"deep dive|interview|इंटरव्यू|ground report|ग्राउंड रिपोर्ट", re.I)
MOST = 8
TOP_DAYS = 3  # "top news" is the most viewed news published this recently


def count_views(text: str) -> dict:
    """"31k" or "1.2K views" as a number, under "views"; nothing when the text is something else."""
    found = re.fullmatch(r"([\d.]+)([KkMm]?)(?: views)?", text or "")
    if not found:
        return {}
    return {"views": int(float(found[1]) * {"": 1, "k": 1000, "m": 1000000}[found[2].lower()])}


def fetch(url: str, tries: int = 3) -> bytes:
    """YouTube's feed now and then answers 404 or 503 for a while; try again before giving up."""
    request = urllib.request.Request(url, headers={"User-Agent": "newsroom-site/1.0"})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return response.read(5_000_000)
        except OSError:
            if attempt == tries - 1 or "feeds" not in url:
                raise
            time.sleep(5 * (attempt + 1))


def split_title(title: str) -> dict:
    """"जगह : शीर्षक | The Deep Dive" into place, headline and programme."""
    title = " ".join(title.split())
    programme = None
    head, bar, tail = title.rpartition("|")
    if bar and "deep dive" in tail.casefold():
        title, programme = head.strip(), "The Deep Dive"
    place, colon, rest = title.partition(" : ")
    if not (colon and rest.strip() and len(place) <= 24):
        place, rest = None, title
    return {"place": place.strip() if place else None, "headline": rest.strip(), "programme": programme}


ABOUT = 1200  # characters of a description shown under the video


def described(text: str) -> str:
    """A YouTube description as readers see it: without hashtags and links, lines kept."""
    lines = (" ".join(re.sub(r"(#|https?://)\S+", "", line).split()) for line in text.splitlines())
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    return text if len(text) <= ABOUT else text[:ABOUT].rsplit(" ", 1)[0] + "…"


def parse(feed: bytes) -> list:
    out = []
    for entry in ET.fromstring(feed).findall("a:entry", NS):
        ident = entry.findtext("y:videoId", default="", namespaces=NS)
        title = entry.findtext("a:title", default="", namespaces=NS)
        published = entry.findtext("a:published", default="", namespaces=NS)
        if not (VIDEO_ID.fullmatch(ident) and title and published):
            continue
        text = entry.findtext("m:group/m:description", default="", namespaces=NS)
        summary = " ".join(re.sub(r"(#|https?://)\S+", "", text.split("\n\n")[0]).split())
        link = entry.find("a:link", NS)
        short = {"short": True} if link is not None and "/shorts/" in link.get("href", "") else {}
        out.append({"id": ident, "published": published, "summary": summary[:220], "about": described(text), **short, **split_title(title)})
    return out


def merge(existing: list, fresh: list, now: datetime) -> list:
    keep = {v["id"]: v for v in existing}
    keep.update({v["id"]: {**keep.get(v["id"], {}), **v} for v in fresh})
    limit = now - timedelta(days=KEEP_DAYS)
    recent = (v for v in keep.values() if datetime.fromisoformat(v["published"]) > limit)
    return sorted(recent, key=lambda v: datetime.fromisoformat(v["published"]), reverse=True)


def shorts(channel: str, get=fetch) -> list:
    """The Shorts among a channel's newest uploads, as playlist entries."""
    return [{**v, "headline": " ".join(v["headline"].replace("*", "").split()), "summary": ""}
            for v in parse(get(FEED + channel)) if v.get("short")]


def add_shorts(listed: list, fresh: list, count: int) -> list:
    """The list with the feed's Shorts in it, newest first; what the list already says about a video stays."""
    out = {v["id"]: v for v in fresh}
    out.update({v["id"]: v for v in listed})
    return sorted(out.values(), key=lambda v: datetime.fromisoformat(v["published"]), reverse=True)[:count]


def walk(node):
    if isinstance(node, dict):
        yield node
        node = list(node.values())
    if isinstance(node, list):
        for child in node:
            yield from walk(child)


AGO = re.compile(r"(\d+) ?(sec|min|h|d|w|mo|y)[a-z]* ago")
UNIT = {"sec": 1, "min": 60, "h": 3600, "d": 86400, "w": 7 * 86400, "mo": 30 * 86400, "y": 365 * 86400}


def since(text: str, now: datetime | None = None) -> str | None:
    """A rough upload date from a playlist's "2 days ago", for when the exact one is not given."""
    found = AGO.search(text or "")
    if not found:
        return None
    gap = timedelta(seconds=int(found[1]) * UNIT[found[2]])
    return ((now or datetime.now(timezone.utc)) - gap).isoformat(timespec="seconds")


def parse_playlist(page: bytes) -> list:
    """Videos and Shorts of a playlist page, in the page's order."""
    found = re.search(r"var ytInitialData = (\{.*?\});</script>", page.decode("utf-8", "replace"), re.S)
    if not found:
        raise ValueError("not a playlist page")
    out = []
    for node in walk(json.loads(found.group(1))):
        extra = {}
        try:
            if "playlistVideoRenderer" in node:
                video = node["playlistVideoRenderer"]
                ident, title, short = video["videoId"], video["title"]["runs"][0]["text"], False
                seconds = video.get("lengthSeconds")
                if str(seconds).isdigit():
                    extra = {"seconds": int(seconds)}
                age = "".join(r.get("text", "") for r in video.get("videoInfo", {}).get("runs", []))
                if since(age):
                    extra["age"] = age
            elif "shortsLockupViewModel" in node:
                video = node["shortsLockupViewModel"]
                ident = video["onTap"]["innertubeCommand"]["reelWatchEndpoint"]["videoId"]
                title, short = video["overlayMetadata"]["primaryText"]["content"], True
                extra = count_views(video["overlayMetadata"].get("secondaryText", {}).get("content"))
            elif "lockupViewModel" in node:
                video = node["lockupViewModel"]
                meta = video["metadata"]["lockupMetadataViewModel"]
                ident, title, short = video["contentId"], meta["title"]["content"], False
                rows = meta["metadata"]["contentMetadataViewModel"]["metadataRows"]
                texts = [p.get("text", {}).get("content", "") for r in rows for p in r.get("metadataParts", [])]
                extra = next(filter(None, map(count_views, texts)), {})
                age = next(filter(since, texts), None)
                if age:
                    extra = {**extra, "age": age}
            else:
                continue
        except (KeyError, IndexError, TypeError):
            continue  # a removed or private entry
        title = " ".join(title.replace("*", "").split())
        if VIDEO_ID.fullmatch(ident) and title:
            out.append({"id": ident, "headline": title, "short": short, **extra})
    return out


class Restricted:
    """Says which videos YouTube restricts (age limit, not family safe); those are never shown.

    A page that cannot be read leaves the earlier verdict standing.
    """

    def __init__(self, get, before=()):
        self.get, self.found, self.checked = get, set(before), set()
        self.about = {}  # descriptions, from the same pages
        self.pages = {}

    def prefetch(self, idents) -> None:
        """Reads the watch pages a few at a time: one after another they take most of a full read."""
        def read(ident):
            try:
                return self.get(WATCH + ident)
            except OSError:
                return b""
        wanted = list(dict.fromkeys(idents))
        with ThreadPoolExecutor(6) as pool:
            self.pages.update(zip(wanted, pool.map(read, wanted)))

    def __call__(self, ident: str) -> bool:
        if ident not in self.checked:
            self.checked.add(ident)
            page = self.pages.pop(ident, None)
            if page is None:
                try:
                    page = self.get(WATCH + ident)
                except OSError:
                    page = b""
            text = re.search(rb'"shortDescription":("(?:[^"\\]|\\.)*")', page)
            if text:
                self.about[ident] = described(json.loads(text[1]))
            if b'"isFamilySafe":false' in page or b"desktopLegacyAgeGateReason" in page:
                self.found.add(ident)
            elif b'"isFamilySafe":true' in page:
                self.found.discard(ident)
        return ident in self.found


def published(ident: str, get=fetch) -> str | None:
    found = re.search(rb'"publishDate":"([^"]+)"', get(WATCH + ident))
    return found.group(1).decode() if found else None


def playlist(ident: str, existing: list, count: int, get=fetch, hidden=lambda ident: False) -> list:
    known = {v["id"]: v for v in existing}
    out = []
    for video in parse_playlist(get(PLAYLIST + ident)):
        if len(out) == count:
            break
        if hidden(video["id"]):
            continue
        age = video.pop("age", None)
        date = known.get(video["id"], {}).get("published")
        if not date:
            try:
                date = published(video["id"], get)
            except OSError:
                date = None
            date = date or since(age)
        if date:
            parts = split_title(video["headline"])
            out.append({**video, "published": date, "place": parts["place"], "headline": parts["headline"], "summary": ""})
    if not out:
        raise ValueError("the playlist has no videos")
    return sorted(out, key=lambda v: datetime.fromisoformat(v["published"]), reverse=True)


def most_watched(popular: list, explainers: set, get=fetch, hidden=lambda ident: False,
                 existing: list = ()) -> list:
    """The most viewed programmes across the channels' popular lists."""
    found = {}
    for ident in popular:
        for video in parse_playlist(get(PLAYLIST + ident)):
            if "views" in video and (video["id"] in explainers or PROGRAMME.search(video["headline"])):
                video.pop("age", None)
                found[video["id"]] = {**video, "place": None, "summary": ""}
    if not found:
        raise ValueError("no programmes in the popular lists")
    known = {v["id"]: v.get("published") for v in existing}
    out = []
    for video in sorted(found.values(), key=lambda v: v["views"], reverse=True):
        if not hidden(video["id"]):
            date = known.get(video["id"]) or published(video["id"], get)
            out.append({**video, "published": date} if date else video)
        if len(out) == MOST:
            break
    return out


def top_news(sources: list, existing: list, now: datetime, get=fetch, count: int = 6,
             skip: set = frozenset(), hidden=lambda ident: False) -> list:
    """The most viewed recent news. sources are playlist ids: the channel's popular list and news playlists."""
    found = {}
    for ident in sources:
        for video in parse_playlist(get(PLAYLIST + ident)):
            if "views" in video and video["id"] not in skip and not PROGRAMME.search(video["headline"]):
                found[video["id"]] = video
    known = {v["id"]: v for v in existing}
    limit, out = now - timedelta(days=TOP_DAYS), []
    for video in sorted(found.values(), key=lambda v: v["views"], reverse=True)[:40]:
        date = known.get(video["id"], {}).get("published") or published(video["id"], get)
        if date and datetime.fromisoformat(date) > limit and not hidden(video["id"]):
            parts = split_title(video["headline"])
            out.append({**video, "published": date, "place": parts["place"], "headline": parts["headline"], "summary": ""})
        if len(out) == count:
            break
    if not out:
        raise ValueError("no recent news with view counts")
    return out


AGE = (("mo", 30 * 86400), ("y", 365 * 86400), ("w", 7 * 86400), ("d", 86400), ("h", 3600), ("m", 60), ("s", 1))


def age(text: str) -> int:
    """"2 wk ago" or "12 days ago" as seconds, so search results can be put newest first."""
    found = re.search(r"(\d+)\s*([a-z]+)", text or "")
    unit = next((size for name, size in AGE if found and found[2].startswith(name)), None)
    return int(found[1]) * unit if unit else 10**10


def city_news(search: str, places: list, existing: list, get=fetch, hidden=lambda ident: False, count: int = 6) -> list:
    """Earlier stories for each city, found by searching the news channel for its name."""
    known = {v["id"]: v for v in existing}
    out = []
    for place in places:
        kept = [v for v in existing if v.get("place") == place]
        try:
            page = get(search + urllib.parse.quote(place))
            found = re.search(r"var ytInitialData = (\{.*?\});</script>", page.decode("utf-8", "replace"), re.S)
            results = []
            for node in walk(json.loads(found.group(1))) if found else ():
                video = node.get("videoRenderer")
                try:
                    ident, title = video["videoId"], video["title"]["runs"][0]["text"]
                except (TypeError, KeyError, IndexError):
                    continue
                if VIDEO_ID.fullmatch(ident) and place in title and not PROGRAMME.search(title):
                    results.append((age(video.get("publishedTimeText", {}).get("simpleText")), ident, title))
            mine = []
            for _, ident, title in sorted(results):
                if len(mine) == count:
                    break
                if hidden(ident):
                    continue
                date = known.get(ident, {}).get("published") or published(ident, get)
                if date:
                    headline = " ".join(re.sub(r"\*+|#\S+", "", split_title(title)["headline"]).split())
                    mine.append({"id": ident, "published": date, "place": place, "headline": headline, "summary": ""})
            out += mine or kept
        except (OSError, ValueError):
            out += kept  # keep the last copy for this city
    return out


def thumbnail(ident: str, folder: Path, get=fetch, sizes=SIZES) -> str | None:
    """The best picture YouTube has, saved once; None leaves the card without one."""
    target = folder / f"{ident}.jpg"
    if target.exists():
        shrink(target)
        return target.name
    for size in sizes:
        try:
            data = get(THUMB.format(id=ident, size=size))
        except OSError:
            continue
        if data.startswith(b"\xff\xd8"):
            folder.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            shrink(target)
            return target.name
    return None


def shrink(target: Path, limit: int = 280_000) -> None:
    """WhatsApp leaves out a large preview picture, so a heavy one is saved again, lighter."""
    if target.stat().st_size <= limit:
        return
    try:
        from PIL import Image
    except ImportError:
        return
    try:
        with Image.open(target) as image:
            picture = image.convert("RGB")
        for quality in (82, 72, 60):
            picture.save(target, "JPEG", quality=quality, optimize=True, progressive=True)
            if target.stat().st_size <= limit:
                break
    except OSError:
        pass  # not a picture Pillow can read: left as it was


def frames(ident: str, folder: Path, get=fetch) -> list:
    """Three stills YouTube takes along the video, saved once, for the moving preview."""
    names = []
    for n in (1, 2, 3):
        target = folder / f"{ident}-{n}.jpg"
        if not target.exists():
            try:
                data = get(THUMB.format(id=ident, size=f"hq{n}"))
            except OSError:
                continue
            if not data.startswith(b"\xff\xd8"):
                continue
            folder.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        names.append(target.name)
    return names


def heads(channel: str, playlists: dict, get=fetch, feeds: dict | None = None) -> list:
    """The ids of the newest few uploads, listed or not."""
    newest = parse(get(FEED + channel))[:3]
    for ident in (feeds or {}).values():
        try:
            newest += shorts(ident, get)[:3]
        except (OSError, ValueError, ET.ParseError):
            pass  # only a backup; the playlist below still says
    if "khabarmach" in playlists:
        try:
            newest += parse_playlist(get(PLAYLIST + playlists["khabarmach"]))[:3]
        except (OSError, ValueError):
            if not feeds:
                raise
    return [v["id"] for v in newest]


def run(site: Path, channel: str, get=fetch, now: datetime | None = None, playlists: dict | None = None,
        popular: list | None = None, search: str | None = None, feeds: dict | None = None) -> list:
    """Each source that fails keeps what it had; returns the names of the ones that failed."""
    out, folder = site / "data" / "videos.json", site / "assets" / "thumbs"
    try:
        data = json.loads(out.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    videos, lists = data.get("videos", []), data.get("lists", {})
    moment, failed = now or datetime.now(timezone.utc), []
    hidden = Restricted(get, data.get("restricted", []))
    hidden.prefetch(v["id"] for group in [videos, *lists.values()] for v in group)
    # taken first, so an upload that arrives during this read still counts as new next time
    try:
        seen = heads(channel, playlists or {}, get, feeds)
    except (OSError, ValueError, ET.ParseError):
        seen = data.get("seen", [])
    try:
        fresh = parse(get(FEED + channel))
        if not fresh:
            raise ValueError("the feed has no videos")
        videos = merge(videos, fresh, moment)
    except (OSError, ValueError, ET.ParseError):
        failed.append("channel")
    for name, ident in (playlists or {}).items():
        try:
            # GitHub's runners are often not given the watch page, so the feed's dates come first
            lists[name] = playlist(ident, videos + lists.get(name, []), SHOW.get(name, 12), get, hidden)
        except (OSError, ValueError):
            failed.append(name)
    for name, ident in (feeds or {}).items():
        try:
            fresh = [v for v in shorts(ident, get) if not hidden(v["id"])]
            lists[name] = add_shorts(lists.get(name, []), fresh, SHOW.get(name, 12))
        except (OSError, ValueError, ET.ParseError):
            failed.append(name + " feed")
    if popular:
        try:
            explainers = {v["id"] for v in lists.get("goldybana", [])}
            if "goldybana" in (playlists or {}):
                explainers |= {v["id"] for v in parse_playlist(get(PLAYLIST + playlists["goldybana"]))}
            dated = videos + [v for group in lists.values() for v in group]
            lists["popular"] = most_watched(popular, explainers, get, hidden, dated)
        except (OSError, ValueError):
            failed.append("popular")
    previous = data.get("section_ids", {})
    sections = {}
    for name in OWN_SECTION:
        if name not in (playlists or {}):
            continue
        sections[name] = previous.get(name, [])
        try:
            sections[name] = [v["id"] for v in parse_playlist(get(PLAYLIST + playlists[name]))] or sections[name]
        except (OSError, ValueError):
            pass  # keep the last list
    news = (popular or [])[:1] + [p for name, p in (playlists or {}).items() if name == "khabarmach"]
    if news:
        try:
            lists["top"] = top_news(news, lists.get("top", []) + videos + lists.get("khabarmach", []), moment, get, skip={i for ids in sections.values() for i in ids}, hidden=hidden)
        except (OSError, ValueError):
            failed.append("top")
    if sum(not n.endswith(" feed") for n in failed) == 1 + len(playlists or {}) + bool(popular) + bool(news):
        raise ValueError("nothing could be read")
    if search:
        current = [v for v in videos if not v.get("programme")] + lists.get("khabarmach", [])
        places = sorted({v["place"] for v in current if v.get("place")})
        lists["cities"] = city_news(search, places, lists.get("cities", []), get, hidden)
    # also drops restricted videos from the feed and from copies kept from earlier imports
    videos = [v for v in videos if not hidden(v["id"])]
    lists = {name: [v for v in group if not hidden(v["id"])] for name, group in lists.items()}
    everything = videos + [v for group in lists.values() for v in group]
    from_search = {v["id"] for v in lists.get("cities", [])} - {v["id"] for v in videos}
    for video in everything:
        sizes = ("oar2", *SIZES) if video.get("short") else SIZES
        video["thumb"] = thumbnail(video["id"], folder, get, sizes)
        video["frames"] = [] if video["id"] in from_search else frames(video["id"], folder, get)
    # a page that could not be read leaves the earlier text, or the feed's
    about = dict(data.get("about", {}))
    for video in everything:
        text = video.pop("about", None)
        if text is not None:
            about[video["id"]] = text
    about.update(hidden.about)
    about = {v["id"]: about[v["id"]] for v in everything if about.get(v["id"])}
    write(out, {"updated": moment.isoformat(timespec="seconds"), "videos": videos, "lists": lists, "section_ids": sections, "about": about,
                "restricted": sorted(hidden.found), "seen": seen})
    used = {v["thumb"] for v in everything} | {name for v in everything for name in v["frames"]}
    for old in folder.glob("*.jpg"):
        if old.name not in used:
            old.unlink()
    return failed


def nothing_new(site: Path, channel: str, playlists: dict, get=fetch, now: datetime | None = None,
                feeds: dict | None = None) -> bool:
    """A quick look, so that the site can be checked often: the newest uploads are already on it."""
    try:
        data = json.loads((site / "data" / "videos.json").read_text(encoding="utf-8"))
        if (now or datetime.now(timezone.utc)) - datetime.fromisoformat(data["updated"]) > timedelta(minutes=25):
            return False  # due for the full read anyway: view counts and removed videos
        known = {v["id"] for group in [data["videos"], *data["lists"].values()] for v in group} | set(data.get("restricted", [])) | set(data.get("seen", []))
        newest = heads(channel, playlists, get, feeds)
        return bool(newest) and all(ident in known for ident in newest)
    except (OSError, ValueError, KeyError, TypeError, ET.ParseError):
        return False


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--site", default="site")
    ap.add_argument("--if-new", action="store_true", help="read everything only when there is a new upload")
    args = ap.parse_args(argv)
    site = Path(args.site)
    config = json.loads((site / "data" / "social.json").read_text(encoding="utf-8"))
    if args.if_new and nothing_new(site, config["youtube"]["channelId"], config.get("playlists") or {}, feeds=config.get("shortsFeeds")):
        print("No new upload.")
        return 0
    try:
        failed = run(site, config["youtube"]["channelId"], playlists=config.get("playlists"), popular=config.get("popular"), search=config.get("citySearch"), feeds=config.get("shortsFeeds"))
    except (OSError, ValueError) as error:
        print(f"Nothing read, site left as it was: {type(error).__name__}", file=sys.stderr)
        return 1
    build.remember(site)
    build.pages(site)
    data = json.loads((site / "data" / "videos.json").read_text(encoding="utf-8"))
    print(f"channel {len(data['videos'])}, " + ", ".join(f"{k} {len(v)}" for k, v in data["lists"].items()))
    if failed:
        print("Kept the last copy for: " + ", ".join(failed), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
