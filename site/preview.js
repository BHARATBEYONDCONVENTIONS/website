"use strict";
// Programme pictures on screen play through three frames of their video. News keeps its own thumbnail.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
  const seen = (box) => {
    const r = box.getBoundingClientRect();
    const tall = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    const wide = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    return r.width > 120 && tall > r.height * 0.6 && wide > r.width * 0.6;
  };
  // news: the Khabarmach and top lists, and the channel's videos that belong to no section
  const isNews = (id) => [...(lists.top || []), ...(lists.khabarmach || [])].some((v) => v.id === id) || news.some((v) => v.id === id && !apart.has(id));
  setInterval(() => {
    if (document.hidden || document.querySelector("dialog[open]")) return;
    document.querySelectorAll("a.tile").forEach((a) => {
      const img = a.querySelector(".shot img"), names = a.video?.frames?.filter((n) => /^[\w-]{11}-[123]\.jpg$/.test(n));
      if (!img || !names?.length || isNews(a.video.id) || !seen(img.parentElement)) return;
      const all = [a.video.thumb, ...names];
      const at = ((a.frame || 0) + 1) % all.length;
      const next = new Image();
      next.onload = () => {
        a.frame = at;
        img.src = next.src;
        img.animate([{ opacity: 0.35 }, { opacity: 1 }], 350);
      };
      next.src = "assets/thumbs/" + all[at];
    });
  }, 1400);
})();
