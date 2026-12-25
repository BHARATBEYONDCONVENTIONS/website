"use strict";
// Updates: the news clips one after another, full screen, moving on by itself. YouTube is contacted only once this opens.
(() => {
  const feed = el("div", { className: "reels-feed" });
  const close = el("button", { type: "button", className: "reels-close", textContent: "✕", ariaLabel: "Close" });
  const box = el("dialog", { className: "reels" }, feed, close);
  box.setAttribute("aria-label", "News updates");
  box.setAttribute("closedby", "closerequest");  // the phone's Back button closes it
  document.body.append(box);

  let clips = [], frame = null, at = -1, playing = false, muted = false, watch = null, done = null, last = 0, length = 0;
  const send = (msg) => frame?.contentWindow?.postMessage(JSON.stringify(msg), "https://www.youtube-nocookie.com");
  const command = (func) => send({ event: "command", func, args: [] });

  function stop() {
    clearTimeout(watch);
    frame?.remove();
    frame = null;
  }
  function start(i) {
    if (i === at && frame) return;
    stop();
    at = i;
    playing = false;
    last = length = 0;
    const v = clips[i], slide = feed.children[i];
    const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&controls=0&rel=0&enablejsapi=1` +
      `&origin=${encodeURIComponent(location.origin)}${muted ? "&mute=1" : ""}`;
    frame = el("iframe", { title: v.headline, allow: "autoplay; encrypted-media", referrerPolicy: "strict-origin-when-cross-origin", src });
    frame.onload = () => send({ event: "listening", id: 1 });
    slide.querySelector(".reel-video").prepend(frame);
    // some phones refuse to start with sound, so try again without it
    watch = setTimeout(() => { if (!playing) { muted = true; command("mute"); command("playVideo"); mark(); } }, 3000);
  }
  function mark() {
    feed.querySelectorAll(".reel-sound").forEach((b) => (b.textContent = muted ? "🔇 Tap for sound" : "🔊"));
  }
  const next = () => feed.children[(at + 1) % clips.length].scrollIntoView({ behavior: "smooth" });

  addEventListener("message", (e) => {
    if (!frame || e.source !== frame.contentWindow) return;
    let data;
    try { data = JSON.parse(e.data); } catch { return; }
    const state = data.event === "onStateChange" ? data.info : data.info?.playerState;
    if (state === 1) playing = true;
    if (data.info?.duration > 0) length = data.info.duration;
    const t = data.info?.currentTime;
    // Shorts start again instead of ending, so also move on when the clock reaches the end or jumps back
    const over = state === 0 || (typeof t === "number" && ((length && t >= length - 0.4) || t < last - 3));
    if (typeof t === "number") last = t;
    if (over && playing) { playing = false; next(); }
  });
  const inView = new IntersectionObserver((entries) => entries.forEach((x) => {
    if (x.isIntersecting && box.open) start([...feed.children].indexOf(x.target));
  }), { root: feed, threshold: 0.7 });

  function slide(v) {
    // a clear layer over the video, so that a swipe moves the list instead of being swallowed by the player
    const layer = el("button", { type: "button", className: "reel-tap", ariaLabel: "Play or pause" });
    layer.onclick = () => {
      if (muted) { muted = false; command("unMute"); command("playVideo"); mark(); return; }
      command(playing ? "pauseVideo" : "playVideo");
      playing = !playing;
    };
    const video = el("div", { className: "reel-video" });
    if (/^[\w-]{11}\.jpg$/.test(v.thumb || "")) video.style.backgroundImage = `url("assets/thumbs/${v.thumb}")`;
    video.append(layer);
    const sound = el("button", { type: "button", className: "reel-sound" });
    sound.onclick = () => { muted = !muted; command(muted ? "mute" : "unMute"); mark(); };
    const send = el("button", { type: "button", textContent: "शेयर करें" });
    send.onclick = () => share(v.headline, page(v), send);
    return el("section", { className: "reel" }, video,
      el("div", { className: "reel-text" }, el("strong", { textContent: v.headline }), el("time", { dateTime: v.published, textContent: ago(v.published) }), sound, send));
  }

  window.openReels = (after) => {
    if (box.open) return;
    done = after;
    clips = [...new Map([...(lists.khabarmach || []), ...news.filter((v) => v.short)].map((v) => [v.id, v])).values()]
      .sort((a, b) => new Date(b.published) - new Date(a.published));
    if (!clips.length) return;
    inView.disconnect();
    feed.replaceChildren(...clips.map(slide));
    mark();
    at = -1;
    box.show();  // not modal, so the bottom bar stays usable
    feed.scrollTop = 0;
    [...feed.children].forEach((s) => inView.observe(s));
    start(0);
  };
  close.onclick = () => box.close();
  window.closeReels = () => box.close();
  box.onclose = () => { stop(); at = -1; done?.(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden && box.open) command("pauseVideo"); });
})();
