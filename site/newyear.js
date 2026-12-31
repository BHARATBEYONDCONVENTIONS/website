// New Year greeting: shows by itself on 31 December 2026 and 1 January 2027 (India time),
// then does nothing. ?ny=1 shows it on any day, for checking.
(() => {
  const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  if (!(day === "2026-12-31" || day === "2027-01-01" || /[?&]ny=1\b/.test(location.search))) return;

  const style = document.createElement("style");
  style.textContent = `
.ny{background:radial-gradient(120% 170% at 50% 0,#0f8a5f,#075c41 48%,#022b1f);color:#fbe7a1;text-align:center;padding:14px 16px 12px;border-bottom:3px solid #d9a441;position:relative;overflow:hidden}
.ny::before,.ny::after{content:"✦  ✧  ✦";position:absolute;top:50%;transform:translateY(-50%);letter-spacing:4px;color:#d9a441;font-size:1.1rem;white-space:pre}
.ny::before{left:18px}.ny::after{right:18px}
.ny b{display:block;font:800 clamp(1.7rem,8.6vw,2.9rem)/1.3 var(--head);background:linear-gradient(100deg,#f3c65c 35%,#fff 50%,#f3c65c 65%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 1px rgba(0,0,0,.55));animation:ny-shine 3.2s linear infinite}
.ny em{display:inline-block;font:800 clamp(1.05rem,4.8vw,1.45rem)/1.5 var(--head);font-style:normal;color:#043d2b;background:linear-gradient(#fff3c4,#e8b84e);border-radius:999px;padding:1px 20px;margin:2px 0 6px;box-shadow:0 3px 10px rgba(0,0,0,.35)}
.ny span{display:block;color:#fff;font-size:.9rem;margin-bottom:2px}
@keyframes ny-shine{from{background-position:125% 0}to{background-position:-125% 0}}
@media (prefers-reduced-motion:reduce){.ny b{animation:none}}
.top{border-bottom:3px solid #d9a441;box-shadow:0 2px 14px rgba(217,164,65,.35)}
@media (max-width:640px){.ny::before,.ny::after{display:none}}
.ny>*{position:relative;z-index:1}
.ny-slides{display:grid;overflow:hidden}
.ny-slide{grid-area:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .7s ease,opacity .7s ease}
.ny-app{color:#fff;text-decoration:none;transform:translateX(105%);opacity:0}
.ny-app img{border-radius:12px;border:2px solid #d9a441}
.ny-app strong{font:800 clamp(1.15rem,5.2vw,1.6rem)/1.6 var(--head);color:#fff}
.ny.two .ny-slide:first-child{transform:translateX(-105%);opacity:0}
.ny.two .ny-app{transform:none;opacity:1}
.ny.two{background:radial-gradient(120% 170% at 50% 0,#f58a1f,#d35a00 48%,#8f3300)}
.ny-app strong{text-shadow:0 2px 3px rgba(0,0,0,.45)}
.ny-app em{color:#8f3300!important;background:#fff!important}
.ny canvas{position:absolute;inset:0;width:100%;height:100%;z-index:0}
.ny-sky{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50}`;
  document.head.append(style);

  const banner = document.createElement("aside");
  banner.className = "ny";
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  banner.innerHTML = `<div class="ny-slides">
<div class="ny-slide"><span>Bharat Beyond Conventions परिवार की ओर से</span><b>नववर्ष 2027</b><em>की हार्दिक शुभकामनाएँ</em></div>${installed ? "" : `
<a class="ny-slide ny-app" href="install/" inert><img src="assets/app/icon-bha-192.png" alt="" width="52" height="52"><strong>BEYOND. News ऐप इंस्टॉल करें</strong><em>⬇ Install App</em></a>`}</div>`;
  document.querySelector("header.top").after(banner);
  // the greeting and the install slide take turns, half a minute each
  if (!installed) setInterval(() => {
    const two = banner.classList.toggle("two");
    banner.querySelectorAll(".ny-slide").forEach((slide, i) => { slide.inert = i !== (two ? 1 : 0); });
  }, 30000);

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // firecrackers inside the greeting: a new burst every little while for as long as it is on screen
  const show = document.createElement("canvas");
  show.setAttribute("aria-hidden", "true");
  banner.prepend(show);
  const g = show.getContext("2d");
  const tints = ["#ffd36b", "#ff8a3d", "#ff6b81", "#fff3c4", "#ffffff"];
  let sparks = [], rockets = [], last = 0, count = 0;
  const crack = (now) => {
    if (show.width !== banner.clientWidth || show.height !== banner.clientHeight) {
      show.width = banner.clientWidth; show.height = banner.clientHeight;
    }
    if (now - last > 620) {
      last = now;
      const side = count++ % 2;
      const x = show.width * (side ? 0.72 + Math.random() * 0.24 : 0.04 + Math.random() * 0.24);
      const top = show.height * (0.14 + Math.random() * 0.4);
      rockets.push({ x, y: show.height + 4, top, lean: (Math.random() - 0.5) * 0.6, tint: tints[count % tints.length] });
    }
    g.clearRect(0, 0, show.width, show.height);
    for (const p of sparks) {
      p.x += p.dx; p.y += p.dy; p.dy += 0.025; p.dx *= 0.975; p.dy *= 0.975; p.life -= 0.013;
      g.globalAlpha = Math.max(p.life, 0); g.strokeStyle = p.tint; g.lineWidth = 2.8; g.shadowBlur = 8; g.shadowColor = p.tint;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.dx * 6, p.y - p.dy * 6); g.stroke();
    }
    sparks = sparks.filter((p) => p.life > 0);
    // sky rockets: climb with a golden tail, then burst where they stop
    g.globalAlpha = 1;
    for (const r of rockets) {
      r.y -= 2.6; r.x += r.lean;
      const tail = g.createLinearGradient(r.x, r.y, r.x, r.y + 30);
      tail.addColorStop(0, "#fff3c4"); tail.addColorStop(1, "rgba(255,170,60,0)");
      g.strokeStyle = tail; g.lineWidth = 3.5; g.shadowColor = "#ffb347";
      g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x - r.lean * 11, r.y + 30); g.stroke();
      if (r.y <= r.top) {
        for (let i = 0; i < 38; i++) {
          const a = (i / 38) * 6.283, v = i % 2 ? 3.3 : 2.1;
          sparks.push({ x: r.x, y: r.y, dx: Math.cos(a) * v, dy: Math.sin(a) * v, life: 1, tint: r.tint });
        }
      }
    }
    rockets = rockets.filter((r) => r.y > r.top);
    requestAnimationFrame(crack);
  };
  requestAnimationFrame(crack);
  const sky = document.createElement("canvas");
  sky.className = "ny-sky";
  sky.setAttribute("aria-hidden", "true");
  document.body.append(sky);
  const w = sky.width = innerWidth, h = sky.height = innerHeight, c = sky.getContext("2d");
  const colours = ["#d9a441", "#fbe7a1", "#b90526", "#ffffff"];
  const bits = Array.from({ length: Math.min(170, Math.round(w / 6)) }, (_, i) => ({
    x: Math.random() * w, y: -Math.random() * h * 0.8, s: 5 + Math.random() * 6,
    v: 2.2 + Math.random() * 2.8, a: Math.random() * 6.3, c: colours[i % colours.length],
  }));
  const start = performance.now();
  const fall = (now) => {
    const t = (now - start) / 1000;
    if (t > 4.5) { sky.remove(); return; }
    c.clearRect(0, 0, w, h);
    c.globalAlpha = t > 3.5 ? 4.5 - t : 1;
    for (const p of bits) {
      p.y += p.v * 2; p.x += Math.sin(p.a += 0.07); c.fillStyle = p.c;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore();
    }
    requestAnimationFrame(fall);
  };
  requestAnimationFrame(fall);
})();
