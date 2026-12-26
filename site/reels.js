"use strict";
// Updates: the news clips one after another, full screen, moving on by itself.
// The installed app gets the first few players ready in the background; a browser visit contacts YouTube only once this opens.
(() => {
  const feed = el("div", { className: "reels-feed" });
  const close = el("button", { type: "button", className: "reels-close", textContent: "✕", ariaLabel: "Close" });
  const box = el("dialog", { className: "reels" }, feed, close);
  box.setAttribute("aria-label", "News updates");
  box.setAttribute("closedby", "closerequest");  // the phone's Back button closes it
  document.body.append(box);

  // one player for the clip on screen, and one loaded ahead for the next so it starts without a wait
  const AHEAD = 3;  // made ready when the app opens
  const players = new Map();
  let clips = [], at = -1, playing = false, muted = false, timers = [], done = null, last = 0;
  const send = (p, msg) => p?.frame.contentWindow?.postMessage(JSON.stringify(msg), "https://www.youtube-nocookie.com");
  const command = (func) => send(players.get(at), { event: "command", func, args: [] });
  const sound = () => { command(muted ? "mute" : "unMute"); command("playVideo"); };

  function make(i, auto) {
    if (players.has(i)) return;
    const v = clips[i];
    const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=${auto ? 1 : 0}&playsinline=1&controls=0&rel=0&enablejsapi=1` +
      `&origin=${encodeURIComponent(location.origin)}${muted ? "&mute=1" : ""}`;
    const p = { frame: el("iframe", { title: v.headline, allow: "autoplay; encrypted-media", referrerPolicy: "strict-origin-when-cross-origin", src }), length: 0 };
    p.frame.onload = () => { send(p, { event: "listening", id: i + 1 }); if (i === at) sound(); };
    players.set(i, p);
    feed.children[i].querySelector(".reel-video").prepend(p.frame);
  }
  function drop(keep) {
    players.forEach((p, i) => { if (!keep.includes(i)) { p.frame.remove(); players.delete(i); } });
  }
  function stop() {
    timers.forEach(clearTimeout);
    drop([]);
  }
  function start(i) {
    if (i === at) return;
    timers.forEach(clearTimeout);
    command("pauseVideo");
    at = i;
    playing = false;
    last = 0;
    drop([i, (i + 1) % clips.length, ...[...players.keys()].filter((k) => k > i && k < AHEAD)]);
    if (players.has(i)) sound(); else make(i, true);
    // some phones refuse to start with sound, so try again without it; after that show whatever the player says
    timers = [
      setTimeout(() => { if (!playing) sound(); }, 1200),
      setTimeout(() => { if (!playing) { muted = true; sound(); mark(); } }, 3500),
      setTimeout(() => players.get(at)?.frame.classList.add("on"), 6000),
    ];
  }
  function mark() {
    feed.querySelectorAll(".reel-sound").forEach((b) => (b.textContent = muted ? "🔇 Tap for sound" : "🔊"));
  }
  const next = () => feed.children[(at + 1) % clips.length].scrollIntoView({ behavior: "smooth" });

  addEventListener("message", (e) => {
    const found = [...players].find(([, p]) => e.source === p.frame.contentWindow);
    if (!found) return;
    const [i, p] = found;
    let data;
    try { data = JSON.parse(e.data); } catch { return; }
    if (data.info?.duration > 0) p.length = data.info.duration;
    if (i !== at) return;
    const state = data.event === "onStateChange" ? data.info : data.info?.playerState;
    if (state === 1) {
      playing = true;
      p.frame.classList.add("on");  // until now the clip's picture showed instead of a black spinner
      if (clips.length > 1) make((at + 1) % clips.length, false);
    }
    const t = data.info?.currentTime;
    // Shorts start again instead of ending, so also move on when the clock reaches the end or jumps back
    const over = state === 0 || (typeof t === "number" && ((p.length && t >= p.length - 0.4) || t < last - 3));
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
    const send = el("button", { type: "button", className: "wa" }, icon("ShareWhatsApp"), "शेयर करें");
    send.onclick = () => whatsapp(v.headline, page(v));
    video.append(send);  // lower left, clear of the channel logo on the picture
    return el("section", { className: "reel" }, video,
      el("div", { className: "reel-text" }, el("strong", { textContent: v.headline }), el("time", { dateTime: v.published, textContent: ago(v.published) }), sound));
  }

  // Lays out the slides for the newest clips; what is already laid out stays, so a loaded player is not loaded again.
  let laid = "";
  function lay() {
    const fresh = [...new Map([...(lists.khabarmach || []), ...news.filter((v) => v.short)].map((v) => [v.id, v])).values()]
      .sort((a, b) => new Date(b.published) - new Date(a.published));
    const key = fresh.map((v) => v.id).join();
    if (key === laid) return clips.length;
    drop([]);
    clips = fresh;
    laid = key;
    feed.replaceChildren(...clips.map(slide));
    return clips.length;
  }
  window.preloadReels = () => {
    if (box.open || document.querySelector("#player[open]") || !lay()) return;
    for (let i = 0; i < Math.min(AHEAD, clips.length); i++) make(i, false);
  };
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const thrifty = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || "");
  if (installed && !thrifty) loaded.then(() => setTimeout(window.preloadReels, 2500));

  window.openReels = (after) => {
    if (box.open) return;
    done = after;
    inView.disconnect();
    if (!lay()) return;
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
