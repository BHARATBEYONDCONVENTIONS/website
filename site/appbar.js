"use strict";
// The bottom bar on phones: Home, Menu, Videos, Updates, Settings. Uses the helpers in app.js.
(() => {
  const root = document.documentElement;
  const theme = () => localStorage.getItem("theme") || "system";
  const paint = () => { if (theme() === "system") delete root.dataset.theme; else root.dataset.theme = theme(); };
  paint();

  const sheet = el("dialog", { className: "inbox sheet" });
  const title = el("h2", { id: "sheet-title" });
  const close = el("button", { type: "button", textContent: "✕", ariaLabel: "Close" });
  const body = el("ul");
  sheet.setAttribute("aria-labelledby", "sheet-title");
  sheet.append(el("div", { className: "inbox-head" }, title, close), body);
  sheet.setAttribute("closedby", "closerequest");  // the phone's Back button closes it
  close.onclick = () => sheet.close();

  const row = (text, note, act) => {
    const b = el("button", { type: "button", className: "row-btn" }, el("strong", { textContent: text }));
    if (note) b.append(el("small", { textContent: note }));
    b.onclick = act;
    return el("li", {}, b);
  };
  function show(name, rows) {
    title.textContent = name;
    body.replaceChildren(...rows);
    if (!sheet.open) sheet.show();  // not modal, so the bar stays usable
    sheet.scrollTop = 0;
  }
  const topics = () => show("Menu", [...document.querySelectorAll("nav.sections a")]
    .filter((a) => !a.hidden && a.hash !== "#top")
    .map((a) => row(a.textContent, a.dataset.en || "", () => { sheet.close(); location.hash = ""; location.hash = a.hash; })));
  const videoList = () => {
    const list = [...new Map([...videos, ...Object.values(lists).flat()].map((v) => [v.id, v])).values()]
      .sort((a, b) => new Date(b.published) - new Date(a.published));
    show("Videos", list.map((v) => {
      const a = el("a", { href: page(v), target: "_blank", rel: "noopener" });
      if (/^[\w-]{11}\.jpg$/.test(v.thumb || "")) a.append(el("img", { src: "assets/thumbs/" + v.thumb, alt: "", loading: "lazy" }));
      a.append(el("span", {}, el("strong", { textContent: v.headline }), el("time", { dateTime: v.published, textContent: ago(v.published) })));
      a.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); sheet.close(); play(v, list); };
      return el("li", {}, a);
    }));
  };
  const NAMES = { system: "System default", light: "Light", dark: "Dark" };
  const settings = () => show("Settings", [
    row("Notifications and app", "Allow news alerts or install the app", () => { sheet.close(); $("ask-open").click(); }),
    row("Theme", NAMES[theme()], () => {
      const order = Object.keys(NAMES);
      localStorage.setItem("theme", order[(order.indexOf(theme()) + 1) % order.length]);
      paint(); settings();
    }),
    row("Share this app", "bharatbeyond.news", (e) => share("Bharat Beyond Conventions", "https://bharatbeyond.news/", e.currentTarget.querySelector("small"))),
    row("Follow us", "YouTube, Facebook, Instagram, X, WhatsApp", () => { sheet.close(); location.hash = ""; location.hash = "#social"; }),
    row("About us", "", () => { sheet.close(); location.hash = ""; location.hash = "#about"; }),
  ]);

  const ICONS = {
    Home: '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>',
    Menu: '<path d="M3 5h3v3H3zm5 0h13v3H8zM3 10.500h3v3H3zm5 0h13v3H8zM3 16h3v3H3zm5 0h13v3H8z"/>',
    Videos: '<path d="M7 3h14v14h-2V5H7zM3 7h14v14H3zm5 3.500v7l6-3.500z" fill-rule="evenodd"/>',
    Updates: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
    Settings: '<path fill-rule="evenodd" d="M10 2h4l.5 2.6 2 .8 2.2-1.5 2.8 2.8-1.500 2.200.8 2 2.600.5v4l-2.600.5-.8 2 1.500 2.200-2.800 2.800-2.200-1.500-2 .8-.5 2.600h-4l-.5-2.600-2-.8-2.200 1.500-2.800-2.800 1.500-2.200-.8-2-2.600-.5v-4l2.600-.5.8-2-1.500-2.200 2.800-2.800 2.200 1.500 2-.8zm2 6.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z"/>',
  };
  const home = () => {
    if (document.querySelector(".sheet[open], .reels[open], #inbox[open]")) return;
    [...bar.children].forEach((x, i) => (i ? x.removeAttribute("aria-current") : x.setAttribute("aria-current", "page")));
  };
  const bar = el("nav", { className: "appbar", ariaLabel: "App menu" });
  const acts = { Home: () => { sheet.close(); if (location.hash === "#explainers") location.hash = "#top"; scrollTo({ top: 0, behavior: "smooth" }); }, Menu: topics, Videos: videoList, Updates: () => { sheet.close(); openReels(home); }, Settings: settings };
  Object.entries(acts).forEach(([name, act]) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = ICONS[name];  // fixed markup from the list above, never data
    const b = el("button", { type: "button" }, el("i", {}, svg), el("span", { textContent: name }));
    b.onclick = () => {
      if (name !== "Updates") closeReels();
      $("inbox").close();
      [...bar.children].forEach((x) => x.removeAttribute("aria-current"));
      b.setAttribute("aria-current", "page");
      act();
    };
    bar.append(b);
  });
  bar.firstChild.setAttribute("aria-current", "page");
  sheet.onclose = home;
  $("inbox").addEventListener("close", home);
  document.body.append(sheet, bar);
})();
