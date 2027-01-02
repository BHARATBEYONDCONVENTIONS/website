"use strict";
// Everything from the data files is inserted as text, never as HTML.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  kids.forEach((k) => node.append(k));
  return node;
};
const https = (u) => { try { const x = new URL(u); return x.protocol === "https:" ? x : null; } catch { return null; } };
const fetchJson = (path) => fetch(path, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(path); return r.json(); });
const dayName = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/* ---------- Videos ---------- */
let videos = [], about = {}, apart = new Set(), lists = {}, news = [], place = "", tab = "latest";
const watch = (v) => "https://www.youtube.com/watch?v=" + v.id;
// The link readers forward: the video's own page on this website.
const page = (v) => new URL(`v/${encodeURIComponent(v.id)}/`, location.href.split("#")[0]).href;
function ago(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (mins < 60) return `${mins} मिनट पहले`;
  if (mins < 1440) return `${Math.floor(mins / 60)} घंटे पहले`;
  if (mins < 10080) return `${Math.floor(mins / 1440)} दिन पहले`;
  return new Date(iso).toLocaleDateString("hi-IN", { day: "numeric", month: "long" });
}
async function share(title, url, button) {
  if (navigator.share) return navigator.share({ title, url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); button.textContent = "लिंक कॉपी हुआ"; } catch { button.textContent = "कॉपी नहीं हुआ"; }
  setTimeout(() => (button.textContent = "शेयर करें"), 1800);
}
const whatsapp = (headline, url) => window.open("https://wa.me/?text=" + encodeURIComponent(headline + "\n" + url), "_blank", "noopener");
// The videos the arrows step through: the row the video was opened from.
let queue = [], at = 0;
function rowOf(a, v) {
  const row = [...a.parentElement.children].map((x) => x.video).filter(Boolean);
  if (row.length > 1) return row;
  // the big video and the tall one stand alone, so take the list they come from
  return [lists.goldybana, lists.khabarmach, news, videos, lists.cities].find((list) => list && list.some((x) => x.id === v.id)) || [v];
}
function step(by) {
  if (queue[at + by]) play(queue[at + by]);
}
// The player for the video on screen and, once that is running, one loaded ahead for the next.
const players = new Map();  // video id -> { frame, ready }
let current = null;
const tell = (p, msg) => p.frame.contentWindow?.postMessage(JSON.stringify(msg), "https://www.youtube-nocookie.com");
const start = (p) => tell(p, { event: "command", func: "playVideo", args: [] });
function load(v, auto) {
  if (players.has(v.id)) return players.get(v.id);
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=${auto ? 1 : 0}&playsinline=1&controls=0&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  const p = { ready: false, frame: el("iframe", { title: v.headline, allow: "autoplay; encrypted-media; picture-in-picture", allowFullscreen: true,
    referrerPolicy: "strict-origin-when-cross-origin", src }) };
  p.frame.onload = () => {
    p.ready = true;
    tell(p, { event: "listening", id: v.id });  // asks YouTube to report when the video plays and ends
    if (p === current && !auto) start(p);
  };
  players.set(v.id, p);
  $("player-frame").append(p.frame);  // never moved afterwards: moving an iframe loads it again
  return p;
}
// Long videos get our own progress bar below the video, as YouTube's is hidden. Tap or drag it to move.
const LONG = 300;  // seconds
let seeking = false;
const clock = (s) => (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function progress(at = current?.last || 0) {
  const length = current?.length || 0;
  $("player-bar").hidden = !(length > LONG);
  if (!(length > LONG)) return;
  if (!seeking) $("player-seek").value = Math.round((at / length) * 1000);
  $("player-clock").textContent = `${clock(at)} / ${clock(length)}`;
}
const sought = () => ($("player-seek").value / 1000) * current.length;
$("player-seek").oninput = () => { seeking = true; progress(sought()); };
$("player-seek").onchange = () => {
  current.last = sought();
  tell(current, { event: "command", func: "seekTo", args: [current.last, true] });
  seeking = false;
  progress();
};
// YouTube's own control bar is hidden, so the sound button is ours, below the video.
let muted = false;
function sound(off) {
  muted = off;
  if (current) tell(current, { event: "command", func: off ? "mute" : "unMute", args: [] });
  $("player-sound").hidden = !off;
}
function show(v) {
  const next = queue[at + 1];
  players.forEach((p, id) => { if (id !== v.id && id !== next?.id) { p.frame.remove(); players.delete(id); } });
  const loaded = players.has(v.id);
  current = load(v, true);
  current.over = current.playing = false;
  current.last = 0;
  players.forEach((p) => p.frame.classList.toggle("on", p === current));
  seeking = false;
  progress(0);
  if (loaded && current.ready) start(current);
}
addEventListener("message", (e) => {
  if (!current || e.source !== current.frame.contentWindow) return;
  let data;
  try { data = JSON.parse(e.data); } catch { return; }
  const state = data.event === "onStateChange" ? data.info : data.info?.playerState;
  if (data.info?.duration > 0) current.length = data.info.duration;
  if (state === 1) {
    if (!current.playing && muted) sound(true);
    current.playing = true;
    if (queue[at + 1]) load(queue[at + 1], false);
  }
  // Shorts start again instead of ending, so also move on when the clock reaches the end or jumps back to the start
  const t = data.info?.currentTime;
  let over = state === 0;
  if (typeof t === "number") {
    over ||= (current.length && t >= current.length - 0.4) || (v_short() && current.last > 3 && t < 1);
    current.last = t;
  }
  progress();
  if (over && current.playing && !current.over) { current.over = true; step(1); }
});
const v_short = () => Boolean(queue[at]?.short);
function play(v, list) {
  if (list) queue = list;
  at = queue.findIndex((x) => x.id === v.id);
  $("player-prev").disabled = at <= 0;
  $("player-next").disabled = at >= queue.length - 1;
  $("player").classList.toggle("short", Boolean(v.short));
  $("player-title").textContent = v.place ? `${v.place} : ${v.headline}` : v.headline;
  $("player-share").onclick = () => whatsapp(v.headline, page(v));
  const text = about[v.id] || v.summary || "";
  $("player-about").textContent = text;
  $("player-about").hidden = !text;
  $("player-about").scrollTop = 0;
  show(v);
  if (!$("player").open) $("player").showModal();
}
// The start of the YouTube description, under every card but the Goldybana explainers'.
function blurb(v) {
  if ((lists.goldybana || []).some((x) => x.id === v.id)) return "";
  const parts = (about[v.id] || v.summary || "").split(/\n+/);
  const start = parts.findIndex((p) => p.length > 120);  // a first line often only repeats the headline
  return parts.slice(Math.max(start, 0)).join(" ");
}
// A real link, so it still works without scripts or in a new tab; a plain click plays it here.
function tile(v, kind, eager) {
  const a = el("a", { className: "tile " + kind, href: page(v), target: "_blank", rel: "noopener" });
  const shot = el("span", { className: "shot" });
  if (/^[\w-]{11}\.jpg$/.test(v.thumb || "")) shot.append(el("img", { src: "assets/thumbs/" + v.thumb, alt: "", loading: eager ? "eager" : "lazy", decoding: "async" }));
  shot.append(el("i", { className: "play", ariaHidden: "true" }));
  const text = el("span", { className: "text" });
  if (v.short && kind !== "clip") text.append(el("span", { className: "brandrow" },
    el("img", { className: "brand", src: "assets/khabarmach.png", alt: "" }), el("span", { className: "stamp", textContent: v.place || "खबरमच" })));
  else if (v.place) text.append(el("span", { className: "stamp", textContent: v.place }));
  if (v.programme || (lists.deep || []).some((x) => x.id === v.id) || /deep dive के/i.test(v.summary || "")) text.append(el("span", { className: "stamp dive", textContent: "The Deep Dive" }));
  text.append(el("strong", { textContent: v.headline }));
  if (kind === "lead" && v.summary) text.append(el("span", { className: "summary", textContent: v.summary }));
  else {
    const note = kind === "clip" ? "" : blurb(v);  // the video box has no room for it
    if (note) text.append(el("span", { className: "blurb", textContent: note }));
  }
  const foot = el("small", {});
  if (v.views && kind !== "clip") foot.append(new Intl.NumberFormat("hi-IN", { notation: "compact" }).format(v.views) + " व्यूज़");
  if (v.published) foot.append(foot.textContent ? " · " : "", el("time", { dateTime: v.published, textContent: ago(v.published) }));
  text.append(foot);
  a.append(shot, text);
  return clickable(a, v);
}
function clickable(a, v) {
  a.video = v;
  a.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); play(v, rowOf(a, v)); };
  return a;
}
// The explainer card: headline with a coloured lead-in, the picture, then the tag and share icons.
function explainer(v) {
  const cut = /^(.{12,}?(?:[?!:]|\s\|))\s*(.+)$/.exec(v.headline);
  const head = el("h3", {}, el("em", { textContent: cut ? cut[1].replace(/\s*\|$/, ":") : v.headline }), cut ? " " + cut[2] : "");
  const shot = el("a", { className: "tile", href: page(v), target: "_blank", rel: "noopener" });
  shot.setAttribute("aria-label", v.headline);
  const picture = el("span", { className: "shot" });
  if (/^[\w-]{11}\.jpg$/.test(v.thumb || "")) picture.append(el("img", { src: "assets/thumbs/" + v.thumb, alt: "", decoding: "async" }));
  picture.append(el("i", { className: "play", ariaHidden: "true" }));
  if (v.seconds) picture.append(el("span", { className: "length", textContent: `${Math.floor(v.seconds / 60)}:${String(v.seconds % 60).padStart(2, "0")}` }));
  shot.append(picture);
  const tag = el("a", { className: "tag", href: "#explainers", textContent: "गोल्डीबना एक्सप्लेनर ›" });
  const url = encodeURIComponent(page(v)), text = encodeURIComponent(v.headline);
  const send = (name, href) => {
    const a = el("a", { href, target: "_blank", rel: "noopener noreferrer", title: name + " पर शेयर करें" }, icon(name));
    a.setAttribute("aria-label", a.title);
    return a;
  };
  const copy = el("button", { type: "button", title: "लिंक कॉपी करें" }, icon("Link"));
  copy.setAttribute("aria-label", copy.title);
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(page(v)); copy.title = "लिंक कॉपी हुआ"; copy.classList.add("done"); } catch { copy.title = "कॉपी नहीं हुआ"; }
    setTimeout(() => copy.classList.remove("done"), 1500);
  };
  const actions = el("span", { className: "actions" }, send("Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + url),
    send("X", `https://twitter.com/intent/tweet?url=${url}&text=${text}`), copy);
  return el("article", { className: "explainer" }, head, clickable(shot, v), el("div", { className: "foot-row" }, tag, actions));
}
function newsList() {
  // "latest" is everything by time, newest first; "top" is the most viewed of the week; "new" is one district's news.
  const top = lists.top || [];
  $("news-tabs").querySelector('[data-tab="top"]').hidden = !top.length;
  $("places").hidden = tab !== "new";
  // reels have a tab of their own and stay out of the other three
  const reels = news.filter((v) => v.short && !apart.has(v.id));
  $("news-tabs").querySelector('[data-tab="reels"]').hidden = !reels.length;
  const featured = (lists.khabarmach || [])[0];  // already shown in the tall video above
  // a city: only its own news, today's first and then the earlier ones
  const older = (lists.cities || []).filter((v) => v.place === place);
  const own = [...new Map([...older, ...news.filter((v) => v.place === place)].map((v) => [v.id, v])).values()]
    .sort((a, b) => new Date(b.published) - new Date(a.published));
  const list = tab === "reels" ? reels : tab === "top" ? top.filter((v) => !v.short && !apart.has(v.id)) : (tab === "latest" ? news : place ? own : news.filter((v) => v !== featured)).filter((v) => !apart.has(v.id) && !v.short);
  $("news-list").classList.toggle("upright", tab === "reels");  // upright pictures, the whole thumbnail
  $("news-list").replaceChildren(...list.slice(0, 6).map((v) => tile(v, "card")));
  $("empty").hidden = Boolean(list.length);
}
function search() {
  const needle = $("q").value.trim().toLowerCase();
  const all = new Map([...videos, ...Object.values(lists).flat()].map((v) => [v.id, v]));
  const list = needle ? [...all.values()].filter((v) => `${v.headline} ${v.place || ""} ${v.summary || ""}`.toLowerCase().includes(needle)) : [];
  $("latest").hidden = !needle;
  $("grid").replaceChildren(...list.map((v) => tile(v, "card")));
  $("meta").textContent = needle ? (list.length ? `${list.length} वीडियो` : "कोई खबर नहीं मिली।") : "";
}
function places() {
  const count = new Map();
  news.forEach((v) => !apart.has(v.id) && !v.short && v.place && count.set(v.place, (count.get(v.place) || 0) + 1));
  const names = ["", ...[...count.keys()].sort((a, b) => count.get(b) - count.get(a))];
  const buttons = names.map((name) => {
    const b = el("button", { type: "button", textContent: name || "सभी" });
    b.setAttribute("aria-pressed", name === place);
    b.onclick = () => { place = name; buttons.forEach((x, i) => x.setAttribute("aria-pressed", names[i] === place)); newsList(); };
    return b;
  });
  $("places").replaceChildren(...buttons);
}
function section(name, box, items, kind) {
  $(name).hidden = !items.length;
  $(box).replaceChildren(...items.map((v) => tile(v, kind)));
}
// New uploads reach an app that is already open: it reloads when nothing is being watched, read or searched.
const idsOf = (d) => [...(d.videos || []), ...Object.values(d.lists || {}).flat()].map((v) => v.id).sort().join();
let have = null;
async function lookForNew() {
  if (have === null || document.hidden || document.querySelector("dialog[open]") || $("q").value || scrollY > 200) return;
  try { if (idsOf(await fetchJson("data/videos.json")) !== have) location.reload(); } catch { /* offline: try later */ }
}
setInterval(lookForNew, 180000);
document.addEventListener("visibilitychange", lookForNew);
async function loadVideos() {
  try {
    const data = await fetchJson("data/videos.json");
    have = idsOf(data);
    videos = Array.isArray(data.videos) ? data.videos : [];
    lists = data.lists || {};
    about = data.about || {};
    apart = new Set(Object.values(data.section_ids || {}).flat());
    if (data.updated) $("updated").textContent = "अपडेट: " + new Date(data.updated).toLocaleString("hi-IN");
  } catch { videos = []; }
  // News: the channel's own videos that are not programmes, plus Khabarmach's news Shorts, newest first.
  news = [...videos.filter((v) => !v.programme), ...(lists.khabarmach || [])].sort((a, b) => new Date(b.published) - new Date(a.published));
  const first = (lists.goldybana || [])[0];
  $("goldybana").hidden = !first;
  $("explainers-grid").replaceChildren(...(lists.goldybana || []).map((v) => tile(v, "card")));
  if (first) $("lead").replaceChildren(explainer(first));
  const clip = (lists.khabarmach || [])[0];
  $("clipbox").hidden = !clip;
  if (clip) $("clip").replaceChildren(tile(clip, "clip", true));
  section("ground", "ground-grid", (lists.ground || []).slice(0, 6), "card");
  section("rajdhani", "rajdhani-grid", (lists.rajdhani || []).slice(0, 6), "card");
  section("popular", "popular-grid", (lists.popular || []).slice(0, 6), "card");
  // The Deep Dive: its playlist, plus new uploads that are not on the playlist yet.
  const dives = [...new Map([...videos.filter((v) => v.programme), ...(lists.deep || [])].map((v) => [v.id, v])).values()];
  section("deep", "deep-grid", dives.sort((a, b) => new Date(b.published) - new Date(a.published)).slice(0, 8), "card");
  // two copies, so the strip loops without a gap; the second is hidden from screen readers
  const run = news.slice(0, 8);
  [...run, ...run].forEach((v, i) => {
    const a = el("a", { href: page(v), textContent: v.headline });
    if (i >= run.length) { a.ariaHidden = "true"; a.tabIndex = -1; }
    a.onclick = (e) => { e.preventDefault(); play(v, news); };
    $("ticker-items").append(a);
  });
  $("ticker").hidden = !run.length;
  places();
  const tabs = [...$("news-tabs").children];
  tabs.forEach((b) => (b.onclick = () => { tab = b.dataset.tab; tabs.forEach((x) => x.setAttribute("aria-pressed", x === b)); newsList(); }));
  newsList();
  $("q").oninput = () => { search(); if ($("q").value) $("latest").scrollIntoView({ block: "start" }); };
  inbox();
  menu();
}
// Menu entries for sections that have nothing to show stay out of the way.
// "#explainers" is a page of its own: every Goldybana explainer, with the rest of the home page put away.
function route() {
  const page = ["explainers", "polls"].find((name) => location.hash === `#${name}`), was = !$("explainers").hidden || !$("polls").hidden;
  for (const name of ["explainers", "polls"]) {
    document.body.classList.toggle(`page-${name}`, page === name);
    $(name).hidden = page !== name;
  }
  if (page) scrollTo({ top: 0, behavior: "instant" });
  // the section asked for was still put away when the browser tried to scroll to it
  else if (was && location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
addEventListener("hashchange", route);
route();
const menu = () => document.querySelectorAll("[data-needs]").forEach((a) => (a.hidden = $(a.dataset.needs).hidden));

/* ---------- The bell: what is new on the site, newest first ---------- */
function inbox() {
  const all = new Map([...news, ...(lists.goldybana || []), ...videos].map((v) => [v.id, v]));
  const items = [...all.values()].sort((a, b) => new Date(b.published) - new Date(a.published)).slice(0, 30);
  const since = Number(localStorage.getItem("seen") || Date.now() - 6 * 3600000);  // first visit: the last six hours
  const fresh = items.filter((v) => new Date(v.published) > since).length;
  $("bell-count").textContent = fresh > 9 ? "9+" : fresh;
  $("bell-count").hidden = !fresh;
  $("bell").onclick = () => {
    $("inbox-list").replaceChildren(...items.map((v) => {
      const a = el("a", { href: page(v), target: "_blank", rel: "noopener" });
      if (/^[\w-]{11}\.jpg$/.test(v.thumb || "")) a.append(el("img", { src: "assets/thumbs/" + v.thumb, alt: "", loading: "lazy" }));
      a.append(el("span", {}, el("strong", { textContent: v.headline }), el("time", { dateTime: v.published, textContent: ago(v.published) })));
      a.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); $("inbox").close(); play(v, items); };
      return el("li", { className: new Date(v.published) > since ? "new" : "" }, a);
    }));
    localStorage.setItem("seen", String(Date.now()));
    $("bell-count").hidden = true;
    if (matchMedia("(max-width:920px)").matches) $("inbox").show();
    else $("inbox").showModal();
  };
  $("inbox-close").onclick = () => $("inbox").close();
}

/* ---------- Daily digest text columns (shown once the exporter has run) ---------- */
async function loadDigest() {
  let data;
  try { data = await fetchJson("data/digest.json"); } catch { return; }
  const articles = Array.isArray(data.articles) ? data.articles : [];
  const days = [...new Set(articles.map((a) => a.date))].sort().reverse();
  if (!days.length) return;
  const show = (day) => $("columns").replaceChildren(...articles.filter((a) => a.date === day).map((a) => {
    const node = el("article", { className: "story", id: a.id });
    if (a.place) node.append(el("span", { className: "stamp", textContent: a.place }));
    node.append(el("h3", { textContent: a.headline }), ...a.body.map((line) => el("p", { textContent: line })));
    return node;
  }));
  days.forEach((d) => $("day").append(el("option", { value: d, textContent: dayName(d) })));
  $("day").onchange = () => show($("day").value);
  show(days[0]);
  $("digest").hidden = false;
  menu();
}

/* ---------- Extras from the internal digest (only items marked approved) ---------- */
const MONTHS = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
// "22-30 दिसंबर" or "1-2 मई 2027"; a month earlier than the digest's own belongs to the next year.
function when(label, digest) {
  const m = /^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s+(\S+)(?:\s+(\d{4}))?/.exec(label || "");
  const base = /(\S+)\s+(\d{4})$/.exec(digest || "");
  if (!m || !base || MONTHS.indexOf(m[3]) < 0) return null;
  const month = MONTHS.indexOf(m[3]);
  const year = m[4] ? +m[4] : +base[2] + (month < MONTHS.indexOf(base[1]) ? 1 : 0);
  return { day: m[2] ? `${m[1]}-${m[2]}` : m[1], month: m[3], end: new Date(year, month, +(m[2] || m[1]), 23, 59) };
}
async function loadExtras() {
  let x;
  try { x = await fetchJson("data/extras.json"); } catch { return; }
  const ok = (list) => (Array.isArray(list) ? list : []).filter((i) => i && i.approved === true && typeof i.text === "string");
  const leads = ok(x.leads);
  const dates = ok(x.dates).map((d) => ({ ...d, at: when(d.when, x.digest) })).filter((d) => d.at && d.at.end >= new Date());
  $("leads-box").hidden = !leads.length;
  $("leads").replaceChildren(...leads.map((l) => el("article", { className: "story" }, el("h3", { textContent: l.text }))));
  $("dates-box").hidden = !dates.length;
  dates.sort((a, b) => a.at.end - b.at.end).slice(0, 10).forEach((d) => $("dates").append(el("li", {},
    el("span", { className: "leaf" }, el("b", { textContent: d.at.day }), el("small", { textContent: d.at.month })), el("span", { textContent: d.text }))));
}

/* ---------- The newsroom's daily ticker (scripts/ticker.py) ---------- */
async function loadDaily() {
  let data;
  try { data = await fetchJson("data/ticker.json"); } catch { return; }
  const items = Array.isArray(data.items) ? data.items.filter((i) => i && typeof i.text === "string") : [];
  if (!items.length || Date.now() - new Date(data.updated) > 48 * 3600e3) return;  // never old news as today's
  let group;
  const nodes = items.map((i) => {
    const node = el("span", {});
    if (i.group && i.group !== group) node.append(el("em", { textContent: (group = i.group) }));
    node.dataset.group = i.group || "";
    const at = /^([^:]{2,30}?)\s*:\s+/.exec(i.text);  // "उदयपुर : …" starts with its place
    if (at) node.append(el("i", { textContent: at[1] }), " " + i.text.slice(at[0].length));
    else node.append(i.text);
    return node;
  });
  const again = nodes.map((n) => { const c = n.cloneNode(true); c.ariaHidden = "true"; return c; });
  $("daily-items").replaceChildren(...nodes, ...again);
  $("daily").hidden = false;
  // the same reading speed however long the file is
  $("daily-items").style.animationDuration = Math.round($("daily-items").scrollWidth / 2 / 70) + "s";
  // the tag after सुर्खियां names the category of the headline now passing it
  const tag = () => {
    const edge = $("daily-items").parentElement.getBoundingClientRect().left + 40;
    const now = [...$("daily-items").children].find((n) => n.getBoundingClientRect().right > edge);
    const name = now ? now.dataset.group : "";
    if ($("daily-group").textContent !== name) $("daily-group").textContent = name;
    $("daily-group").hidden = !name;
  };
  tag();
  setInterval(() => { if (!document.hidden) tag(); }, 400);
}

/* ---------- Social ---------- */
// Plain links with icons; nothing is loaded from those sites. The icon markup is fixed here, never data.
const ICONS = {
  ShareWhatsApp: '<path fill="#25d366" stroke="#fff" stroke-width="1.6" d="M3.500 20.500l1.300-4.400a8.500 8.500 0 1 1 3.200 3.200z"/><path fill="#fff" d="M9 7.500c.4 0 .7 0 .9.500l.8 1.900-.8 1.100c.8 1.600 1.900 2.700 3.600 3.500l.9-1.100 2 .9c0 1.200-.9 2.100-2.100 2.100-3.300-.2-7.100-4-7.100-6.900 0-.9.8-2 1.800-2z"/>',
  Link: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400l-1.200 1.200"/><path d="M14 10a4.500 4.500 0 0 0-6.400 0l-3 3A4.500 4.500 0 0 0 11 19.400l1.200-1.200"/></g>',
  YouTube: '<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="M10 9l5 3-5 3z" fill="#b90526"/>',
  Facebook: '<path fill="currentColor" d="M14 22v-8h3l.5-3.5H14V8.4c0-1 .3-1.7 1.8-1.7h1.9V3.6c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.6v2.4h-3V14h3v8z"/>',
  Instagram: '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17.2" cy="6.8" r="1.4" fill="currentColor"/>',
  X: '<path fill="currentColor" d="M3 3h5l4.500 6.100L17.800 3H20l-6.500 7.400L21 21h-5l-4.800-6.600L5.400 21H3.200l6.900-7.900z"/>',
  WhatsApp: '<path fill="none" stroke="currentColor" stroke-width="2" d="M3.500 20.500l1.300-4.400a8.500 8.500 0 1 1 3.200 3.200z"/><path fill="currentColor" d="M9 7.500c.4 0 .7 0 .9.500l.8 1.900-.8 1.100c.8 1.600 1.900 2.700 3.600 3.500l.9-1.100 2 .9c0 1.200-.9 2.100-2.100 2.100-3.300-.2-7.100-4-7.100-6.900 0-.9.8-2 1.800-2z"/>',
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = ICONS[name];
  return svg;
}
function link(url, label) { return el("a", { href: url.href, target: "_blank", rel: "noopener noreferrer", textContent: label }); }
async function loadSocial() {
  let cfg = {};
  try { cfg = await fetchJson("data/social.json"); } catch { /* shown as empty below */ }
  const profiles = [
    ["YouTube", "YT", https((cfg.youtube || {}).url)],
    ["Facebook", "f", https((cfg.facebook || {}).pageUrl)],
    ["Instagram", "IG", https((cfg.instagram || {}).profileUrl)],
    ["X", "X", /^[A-Za-z0-9_]{1,15}$/.test((cfg.x || {}).handle || "") ? new URL("https://x.com/" + cfg.x.handle) : null],
    ["WhatsApp", "WA", https((cfg.whatsapp || {}).channelUrl)],
  ].filter((p) => p[2]);
  // YouTube and X have links that ask the visitor to subscribe / follow at once. The others have none,
  // so their page opens, where the follow button is one tap away.
  const follow = (name, url) => {
    if (name === "X") return new URL("https://x.com/intent/follow?screen_name=" + cfg.x.handle);
    const to = new URL(url);
    if (name === "YouTube") to.searchParams.set("sub_confirmation", "1");
    return to;
  };
  const icons = profiles.map(([name, , url]) => {
    const handle = name === "WhatsApp" ? "WhatsApp चैनल" : "@" + url.pathname.split("/").filter(Boolean).pop().replace(/^@/, "");
    const action = name === "YouTube" ? "सब्सक्राइब करें" : name === "WhatsApp" ? "जॉइन करें" : "फॉलो करें";
    const a = link(follow(name, url), "");
    a.className = "follow";
    a.setAttribute("aria-label", `${name} ${handle} — ${action}`);
    a.append(el("span", { className: "social-icon" }, icon(name)), el("span", { className: "who" }, el("small", { textContent: handle }), el("b", { textContent: action })));
    return a;
  });
  $("channels").replaceChildren(...icons);
  $("nosocial").hidden = profiles.length > 0;
  $("chips").replaceChildren(...profiles.map(([name, , url]) => {
    const a = link(follow(name, url), "");
    const label = name + (name === "YouTube" ? " सब्सक्राइब करें" : " पर फॉलो करें");
    a.className = "chip"; a.setAttribute("aria-label", label); a.title = label; a.append(icon(name)); return a;
  }));
  const wa = profiles.find((p) => p[0] === "WhatsApp");
  if (wa) { $("wa-link").href = wa[2].href; $("wa-band").hidden = false; }
  $("foot-links").replaceChildren(...profiles.map(([name, , url]) => { const a = link(url, ""); a.append(icon(name), name); return a; }));
}

$("year").textContent = new Date().getFullYear();
$("today").textContent = new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" });
$("player-prev").onclick = () => step(-1);
$("player-next").onclick = () => step(1);
$("player").onkeydown = (e) => {
  if (e.target === $("player-seek") || e.target === $("player-about")) return;  // the arrows move within the video there
  if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); step(1); }
};
$("player").onclick = (e) => { if (e.target === $("player")) $("player").close(); };
$("player-sound").onclick = () => sound(false);
$("player-close").onclick = () => $("player").close();
$("player").onclose = () => { sound(false); $("player-frame").replaceChildren(); players.clear(); current = null; };  // stops the sound
const loaded = loadVideos();
loadDigest();
loadExtras();
loadSocial();
loadDaily();

/* ---------- An alert opens its video here, in the player: ?v=<video id> ---------- */
async function openLinked(url) {
  const to = new URL(url);
  const id = to.searchParams.get("v") || to.pathname.match(/\/v\/([\w-]{11})\/?$/)?.[1];  // older alerts link to the video's own page
  if (!/^[\w-]{11}$/.test(id || "") || ($("player").open && queue[at]?.id === id)) return;
  await loaded;
  const has = (list) => list?.some((v) => v.id === id);
  const list = [news, lists.goldybana, videos, ...Object.values(lists)].find(has);
  if (!list) return location.assign("v/" + id + "/");  // not on the home page: its own page still plays it
  if ($("inbox").open) $("inbox").close();
  play(list.find((v) => v.id === id), list);
  // Nobody tapped on this page, so a browser may refuse to start with sound: start muted then.
  const player = current;
  setTimeout(() => {
    if (player !== current || player.playing) return;
    sound(true);
    start(player);
  }, 3000);
}
openLinked(location.href);
if (new URLSearchParams(location.search).has("v")) history.replaceState(null, "", location.pathname + location.hash);
// The installed app is only brought forward by an alert on some computers, so it opens the link itself.
window.launchQueue?.setConsumer(({ targetURL }) => {
  if (!targetURL || targetURL === location.href) return;
  openLinked(targetURL);
});

// The link of a just-tapped alert, left by push/onesignal/OneSignalSDKWorker.js.
async function takeAlert() {
  if (!window.caches || document.hidden) return;
  try {
    const box = await caches.open("bbc-alert"), kept = await box.match("/alert-link");
    if (!kept) return;
    const { url, at: when } = await kept.json();
    await box.delete("/alert-link");
    if (Date.now() - when < 120000) openLinked(url);
  } catch { /* storage refused: the link in the address still works */ }
}
takeAlert();
addEventListener("focus", takeAlert);
document.addEventListener("visibilitychange", takeAlert);
navigator.serviceWorker?.addEventListener("message", (e) => {
  if (typeof e.data?.alertLink === "string") takeAlert();  // a hidden window leaves it for the one on screen
});
navigator.serviceWorker?.startMessages();
