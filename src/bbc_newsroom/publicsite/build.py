"""The copy of the site that goes online: everything in site/ except notes and unapproved items.

Anything in the uploaded folder can be downloaded, whether or not a page shows it.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import tempfile
from html import escape
from pathlib import Path
from urllib.parse import quote


def write(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False, suffix=".tmp") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=1)
    Path(handle.name).replace(path)  # the site never reads a half-written file


# One page per video, so a forwarded link opens the website and shows the picture and headline.
# YouTube's player loads only when the reader presses play.
PAGE = """<!doctype html>
<html lang="hi" translate="no">
<head>
<meta name="google" content="notranslate">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | Bharat Beyond Conventions</title>
<meta property="og:type" content="article">
<meta property="og:site_name" content="Bharat Beyond Conventions">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{text}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<link rel="icon" href="../../assets/icon.svg">
<link rel="stylesheet" href="../../style.css">
</head>
<body>
<header class="top"><div class="wrap bar"><a href="../../"><img class="logo" src="../../assets/logo-horizontal-light.svg" alt="Bharat Beyond Conventions"></a></div></header>
<main class="wrap watch{shape}">
<a id="play" class="shot" href="https://www.youtube.com/watch?v={ident}"><img src="{shot}" alt=""><i class="play" aria-hidden="true"></i></a>
<div class="watch-head"><h1>{title}</h1><a class="btn wa" href="{wa}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#25d366" stroke="#fff" stroke-width="1.6" d="M3.500 20.500l1.300-4.400a8.500 8.500 0 1 1 3.200 3.200z"/><path fill="#fff" d="M9 7.500c.4 0 .7 0 .9.500l.8 1.900-.8 1.100c.8 1.600 1.900 2.700 3.600 3.500l.9-1.100 2 .9c0 1.200-.9 2.100-2.100 2.100-3.300-.2-7.100-4-7.100-6.900 0-.9.8-2 1.800-2z"/></svg>शेयर करें</a></div>
<p id="sound" hidden><button class="btn" type="button">🔊 आवाज़ चालू करें</button></p>
<p><a class="btn" href="../../">सभी खबरें देखें</a></p>
</main>
<script>
// Starts the video by itself, for readers who tapped an alert or a shared link. Where the phone
// or browser will not start it with sound, it plays muted and offers a button for the sound.
(function () {{
  window.launchQueue?.setConsumer(({{ targetURL }}) => {{
    if (targetURL && targetURL !== location.href && /\\/v\\/|[?&]v=/.test(targetURL)) location.assign(targetURL);
  }});
  var frame = document.createElement("iframe"), sound = document.getElementById("sound"), started = false;
  var link = document.getElementById("play");
  function send(message) {{ frame.contentWindow.postMessage(JSON.stringify(message), "https://www.youtube-nocookie.com"); }}
  function command(name) {{ send({{ event: "command", func: name, args: [] }}); }}
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.title = document.querySelector("h1").textContent;
  frame.className = "shot";
  addEventListener("message", function (e) {{
    if (e.source !== frame.contentWindow) return;
    var data;
    try {{ data = JSON.parse(e.data); }} catch (error) {{ return; }}
    var state = data.event === "onStateChange" ? data.info : data.info && data.info.playerState;
    if (state === 1 || state === 3) started = true;
  }});
  frame.onload = function () {{
    send({{ event: "listening", id: "{ident}" }});
    setTimeout(function () {{
      if (started) return;
      command("mute");
      command("playVideo");
      sound.hidden = false;
    }}, 2500);
  }};
  sound.onclick = function () {{ command("unMute"); command("playVideo"); sound.hidden = true; }};
  frame.src = "https://www.youtube-nocookie.com/embed/{ident}?autoplay=1&playsinline=1&controls=0&rel=0&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
  link.replaceWith(frame);
}})();
</script>
<!-- Cloudflare Web Analytics: visitor counts, no cookies. The token is public by design. -->
<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{{"token": "3e704dffdaae4b988ab913df62a576d8"}}'></script>
</body>
</html>
"""


KEPT = 20000  # pages kept for older videos, so that a forwarded link goes on opening


def _read(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _current(data: dict) -> dict:
    return {v["id"]: v for group in [data.get("videos", []), *data.get("lists", {}).values()]
            for v in group if re.fullmatch(r"[\w-]{11}", v.get("id", ""))}


def remember(site: Path, earlier: dict | None = None) -> None:
    """Keeps the little a page needs of every video, in data/archive.json, after it leaves the lists."""
    data = _read(site / "data" / "videos.json")
    kept = {**(earlier or {}), **_read(site / "data" / "archive.json")}
    for ident, video in _current(data).items():
        kept[ident] = {k: video[k] for k in ("headline", "summary", "short", "published") if video.get(k)}
    for ident in data.get("restricted", []):
        kept.pop(ident, None)
    newest = sorted(kept.items(), key=lambda item: item[1].get("published", ""), reverse=True)[:KEPT]
    write(site / "data" / "archive.json", dict(newest))


def pages(site: Path) -> int:
    """Writes v/<video id>/index.html for every video in data/videos.json."""
    try:
        data = json.loads((site / "data" / "videos.json").read_text(encoding="utf-8"))
        base = json.loads((site / "data" / "social.json").read_text(encoding="utf-8")).get("siteUrl", "")
    except (OSError, ValueError):
        return 0
    current = _current(data)
    older = {i: {**v, "id": i} for i, v in _read(site / "data" / "archive.json").items()
             if re.fullmatch(r"[\w-]{11}", i) and i not in data.get("restricted", [])}
    found = {**older, **current}
    base = base.rstrip("/") + "/" if base else ""
    for ident in data.get("restricted", []):  # a restricted video loses its page and picture
        if re.fullmatch(r"[\w-]{11}", ident):
            shutil.rmtree(site / "v" / ident, ignore_errors=True)
            (site / "assets" / "thumbs" / f"{ident}.jpg").unlink(missing_ok=True)
    for ident, video in found.items():
        # an older video's picture is no longer kept on the site, so YouTube's own is used
        if ident in current:
            thumb = video.get("thumb") or f"{ident}.jpg"
            shot, image = f"../../assets/thumbs/{thumb}", f"{base}assets/thumbs/{thumb}"
        else:
            shot = image = f"https://i.ytimg.com/vi/{ident}/hqdefault.jpg"
        folder = site / "v" / ident
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "index.html").write_text(PAGE.format(
            ident=ident, shot=escape(shot), title=escape(video.get("headline", "")),
            text=escape(video.get("summary") or "जनता की आवाज़। जनता का विश्वास।"),
            url=escape(f"{base}v/{ident}/"), image=escape(image),
            wa=escape("https://wa.me/?text=" + quote(video.get("headline", "") + "\n" + f"{base}v/{ident}/", safe="")),
            shape=" short" if video.get("short") else ""), encoding="utf-8")
    return len(found)


def run(site: Path, out: Path) -> Path:
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(site, out, ignore=shutil.ignore_patterns("*.md", "*.tmp", "_preview*"))
    extras = out / "data" / "extras.json"
    if extras.exists():
        data = json.loads(extras.read_text(encoding="utf-8"))
        public = {k: [i for i in v if i.get("approved") is True] if isinstance(v, list) else v
                  for k, v in data.items() if k != "explainers"}  # planned explainers stay in the newsroom
        extras.write_text(json.dumps(public, ensure_ascii=False, indent=1), encoding="utf-8")
    pages(out)
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=Path("site"))
    parser.add_argument("--out", type=Path, default=Path("dist/public-site"))
    args = parser.parse_args()
    print(run(args.site, args.out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
