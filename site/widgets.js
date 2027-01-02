// Small widgets under the tickers: weather for Rajasthan cities, and a WhatsApp button for readers' news.
// Weather comes from MET Norway (free, CC BY 4.0, must be credited) and is kept for three hours, as they ask.
// The button appears only when data/social.json has "newsWhatsApp": "91XXXXXXXXXX".
(() => {
  // they appear from 1 January 2027 (India time); ?widgets=1 shows them before that
  if (Date.now() < Date.parse("2027-01-01T00:00:00+05:30") && !new URLSearchParams(location.search).has("widgets")) return;
  const CITIES = [["जयपुर", 26.9124, 75.7873], ["उदयपुर", 24.5854, 73.7125], ["बांसवाड़ा", 23.5461, 74.435],
    ["डूंगरपुर", 23.8417, 73.7147], ["कोटा", 25.2138, 75.8648], ["जोधपुर", 26.2389, 73.0243]];
  const KEEP = 3 * 3600000;
  // more towns, only to give the reader's own spot a name without sending it to anyone else
  const TOWNS = [...CITIES, ["अजमेर", 26.4499, 74.6399], ["बीकानेर", 28.0229, 73.3119], ["अलवर", 27.553, 76.6346], ["भरतपुर", 27.2152, 77.503],
    ["सीकर", 27.6094, 75.1399], ["भीलवाड़ा", 25.3463, 74.6364], ["चित्तौड़गढ़", 24.8887, 74.6269], ["राजसमंद", 25.0715, 73.883],
    ["प्रतापगढ़", 24.0316, 74.7787], ["पाली", 25.7711, 73.3234], ["सिरोही", 24.886, 72.858], ["बाड़मेर", 25.7532, 71.4181],
    ["जैसलमेर", 26.9157, 70.9083], ["श्रीगंगानगर", 29.9038, 73.8772], ["चूरू", 28.292, 74.965], ["झुंझुनूं", 28.1317, 75.402],
    ["टोंक", 26.1664, 75.7885], ["सवाई माधोपुर", 26.0173, 76.356], ["झालावाड़", 24.5973, 76.1610], ["नागौर", 27.202, 73.7336],
    ["दिल्ली", 28.6139, 77.209], ["अहमदाबाद", 23.0225, 72.5714], ["इंदौर", 22.7196, 75.8577], ["मुंबई", 19.076, 72.8777]];

  const style = document.createElement("style");
  style.textContent = `
.widgets{margin-top:14px;display:flex;flex-direction:column;gap:10px}
.wx{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 14px}
.wx-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.wx-head b{font:800 1.1rem/1.5 var(--head)}
.wx-head a{font-size:.7rem;color:var(--muted)}
.wx ul{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;list-style:none;margin:6px 0 0;padding:0}
@media (max-width:640px){.wx ul{grid-template-columns:repeat(3,1fr)}}
.wx li{text-align:center;border:1px solid var(--line);border-radius:12px;padding:6px 4px;line-height:1.35}
.wx li span{display:block;font-size:.82rem;font-weight:700}
.wx li i{display:block;font-style:normal;font-size:1.5rem}
.wx li strong{display:block;font:800 1.15rem/1.4 var(--head);color:var(--text-accent)}
.wx button{font:inherit;font-size:.82rem;font-weight:700;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--text-accent);padding:4px 14px;cursor:pointer}
.wx-ask{margin:8px 0 0;text-align:center}
.wx-here{display:flex;align-items:center;justify-content:center;gap:14px;margin:6px 0 2px;line-height:1.35}
.wx-here i{font-style:normal;font-size:2.4rem}
.wx-here strong{font:800 2rem/1.3 var(--head);color:var(--text-accent)}
.wx-here span{font-weight:700}
.wx-here small{display:block;font-weight:400;color:var(--muted)}
.wx-day{margin:8px 0 0;font-size:.82rem;font-weight:700;display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding-top:8px}
.wx .wx-hours{grid-template-columns:repeat(8,1fr)}
@media (max-width:640px){.wx .wx-hours{grid-template-columns:repeat(4,1fr)}}
.wx-hours li strong{font-size:1rem}
.wx-hours li span{font-size:.74rem;white-space:nowrap}
.wx-hours li{padding:6px 1px}
.tiles{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;order:0;width:100%;max-width:1200px;margin:0 auto}
@media (max-width:560px){.tiles{gap:6px}.tile b{font-size:clamp(.8rem,3.7vw,1.1rem)!important;white-space:normal!important;line-height:1.25!important}.tile small{font-size:.74rem!important}}
.save{grid-row:2;grid-column:2;order:9;justify-self:center;text-align:center;font-size:clamp(.74rem,3.2vw,.9rem);font-weight:700;line-height:1.35;color:var(--text-accent);border:1px solid var(--line);border-radius:999px;background:var(--card);padding:5px 10px;text-decoration:none}
@media (max-width:560px){.tiles{grid-template-columns:repeat(3,1fr)}.tile.send-tile{order:5!important}.tile.day-tile{order:4!important}.tile.gov-tile{order:6!important}.save{grid-row:3!important}}
.nums .gov a{justify-content:space-between}
.gov a u{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#fff;border:1px solid var(--line);text-decoration:none}
.gov a u img,.gov a u svg{width:32px;height:32px;object-fit:contain}
.gov a span{flex:1}
.poll{order:10;scroll-margin-top:170px;width:100%;max-width:660px;margin:0 auto;box-sizing:border-box;background:var(--navy);color:#fff;border:2px solid #e0b252;border-radius:16px;padding:12px 14px}
.poll-top{display:flex;flex-direction:column;justify-content:center;min-height:210px;margin:-12px -14px 12px;padding:12px 158px 12px 14px;background:#e3b14a url(assets/goldybana-thinking.webp) right 0 bottom/auto 230px no-repeat;color:#22272e;border-radius:13px 13px 0 0}
@media (max-width:420px){.poll-top{padding-right:110px;background-position:right -28px bottom 0;background-size:auto 210px}.poll .poll-top h3{font-size:1.55rem}}
.poll h2{margin:0;font:800 .9rem/1.4 var(--head)}
.poll h2 img{display:block;width:100%;max-width:240px;height:auto;margin-bottom:6px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}
.poll{border-width:3px;animation:poll-glow 1.8s ease-in-out infinite}
@keyframes poll-glow{0%,100%{box-shadow:0 0 0 0 rgba(184,13,42,.75)}50%{box-shadow:0 0 0 9px rgba(184,13,42,0),0 0 26px 6px rgba(227,177,74,.85)}}
@media (prefers-reduced-motion:reduce){.poll{animation:none;box-shadow:0 0 18px 3px rgba(227,177,74,.8)}}
.poll h3{margin:6px 0 0;font:800 2rem/1.35 var(--head)}
.poll h3 small{display:block;margin-top:4px;font:700 1rem/1.35 var(--head)}
.poll ul{display:grid;grid-template-columns:1fr 1fr;gap:8px;list-style:none;margin:0;padding:0}
@media (max-width:560px){.poll ul:not(.pics){grid-template-columns:1fr}}
.poll li button{position:relative;display:flex;justify-content:space-between;gap:10px;width:100%;overflow:hidden;font:700 1rem/1.4 var(--head);text-align:left;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:12px;padding:10px 12px;cursor:pointer}
.poll li button:disabled{cursor:default}
/* a lit box goes round the four answers until one is picked; clockwise in the two-column grid */
.poll li button:not(:disabled){animation:poll-turn 4s linear infinite}
.poll .pics li:nth-child(2) button{animation-delay:1s}
.poll .pics li:nth-child(4) button{animation-delay:2s}
.poll .pics li:nth-child(3) button{animation-delay:3s}
@keyframes poll-turn{0%,24%{border-color:#ffd66b;box-shadow:inset 0 0 0 3px #ffd66b,0 0 16px rgba(255,214,107,.9);background-color:rgba(255,214,107,.18)}25%,100%{border-color:rgba(255,255,255,.35);box-shadow:none;background-color:transparent}}
@media (prefers-reduced-motion:reduce){.poll li button:not(:disabled){animation:none}}
.poll li button[aria-pressed=true]{border-color:#e0b252;border-width:2px}
.poll li button i{position:absolute;inset:0 auto 0 0;background:var(--accent);width:0;transition:width .8s}
.poll li button span{position:relative}
.poll .pics li button{flex-direction:column;justify-content:flex-start;gap:6px;height:100%;padding:6px;text-align:center}
.poll li button img{position:relative;display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px}
.poll .pics li button span:empty{display:none}
/* the speech bubble sits inside the picture, beside the speaker, with its tail towards them */
.poll .pics li button.sorry::before{content:"मुझे माफ़ करो\\A I'm Sorry";white-space:pre;position:absolute;z-index:1;right:9px;top:11px;background:#fff;color:#22272e;box-sizing:border-box;width:98px;border-radius:50%;padding:7px 2px;font:800 .72rem/1.35 var(--head);text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.45);animation:poll-say .5s ease-out}
.poll .pics li button.sorry::after{content:"";position:absolute;z-index:2;right:72px;top:49px;width:16px;height:16px;background:#fff;clip-path:polygon(45% 0,100% 20%,0 100%);animation:poll-say .5s ease-out}
.poll .pics li:nth-child(3) button.sorry::before{right:auto;left:9px}
.poll .pics li:nth-child(3) button.sorry::after{right:auto;left:72px;clip-path:polygon(0 20%,55% 0,100% 100%)}
@media (max-width:480px){.poll .pics li button.sorry::before{right:7px;top:8px;width:72px;padding:5px 1px;font-size:.56rem}.poll .pics li button.sorry::after{right:54px;top:35px;width:12px;height:12px}.poll .pics li:nth-child(3) button.sorry::before{right:auto;left:7px}.poll .pics li:nth-child(3) button.sorry::after{right:auto;left:54px}}
/* the pictures move: a slow zoom while waiting, then a fade-in and a small bow when they say sorry */
.poll .pics li button:not(:disabled):not(.sorry) img{animation:poll-zoom 6s ease-in-out infinite alternate}
.poll .pics li button.sorry img{transform-origin:50% 100%;animation:poll-fade .6s ease-out,poll-bow 2.4s ease-in-out .6s infinite}
@keyframes poll-zoom{from{transform:scale(1);clip-path:inset(0 round 8px)}to{transform:scale(1.08);clip-path:inset(3.7% round 8px)}}
@keyframes poll-fade{from{opacity:.15}}
@keyframes poll-bow{0%,55%,100%{transform:perspective(420px) rotateX(0)}28%{transform:perspective(420px) rotateX(-13deg)}}
@media (prefers-reduced-motion:reduce){.poll .pics li button img{animation:none!important}}
.poll .pics.picked li:not(.me){display:none}
.poll .pics.picked li.me{grid-column:1/-1;animation:poll-grow .6s ease-out}
.poll .pics.picked li.me button{animation:none}
.poll .pics.picked li.me button>span{font-size:1.25rem}
.poll .pics.picked li.me button.sorry::before{width:170px;right:18px;top:20px;padding:14px 4px;font-size:1.15rem}
.poll .pics.picked li.me button.sorry::after{right:134px;top:90px;width:28px;height:28px}
.poll .pics.picked li.me:nth-child(3) button.sorry::before{right:auto;left:18px}
.poll .pics.picked li.me:nth-child(3) button.sorry::after{right:auto;left:134px}
@media (max-width:480px){.poll .pics.picked li.me button.sorry::before{width:124px;right:12px;top:14px;padding:10px 2px;font-size:.82rem}.poll .pics.picked li.me button.sorry::after{right:96px;top:66px;width:20px;height:20px}.poll .pics.picked li.me:nth-child(3) button.sorry::before{right:auto;left:12px}.poll .pics.picked li.me:nth-child(3) button.sorry::after{right:auto;left:96px}}
.poll .poll-choose[hidden]{display:none}
@keyframes poll-grow{from{transform:scale(.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.poll .pics.picked li.me{animation:none}}
.poll .pics li:nth-child(4) button.sorry::before{content:"हमें माफ़ करो\\A We are sorry"}
.poll .pics li:nth-child(3) button.sorry::before{content:"अब तो सुधर जा!\\A Mend your ways!"}
@keyframes poll-say{from{transform:scale(.3);opacity:0}}
.poll p{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:10px 0 0;font-size:.82rem}
.poll .poll-choose{justify-content:center;margin:0 0 10px;font:800 1.35rem/1.3 var(--head);color:#ffd66b}
.poll-left{display:inline-block;background:#e3b14a;color:#22272e;border-radius:999px;padding:3px 10px;margin-left:4px;font-size:.95rem;font-variant-numeric:tabular-nums}
.poll p a{background:#128c4a;color:#fff;border-radius:999px;padding:6px 14px;font-weight:800;text-decoration:none}
.poll form{display:flex;flex-direction:column;gap:6px;margin:10px 0 0}
.poll label{font-weight:700;font-size:.92rem}
.poll textarea{box-sizing:border-box;width:100%;font:inherit;font-size:1rem;border:0;border-radius:10px;padding:8px 10px;resize:vertical;color:#22272e;background:#fff}
.poll form button{align-self:flex-end;font:800 .9rem var(--head);color:#22272e;background:#e0b252;border:0;border-radius:999px;padding:6px 18px;cursor:pointer}
.dd{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 14px}
.dd>b{display:block;font:800 1.15rem/1.5 var(--head)}
.dd-sun{display:flex;flex-wrap:wrap;gap:8px 22px;margin:4px 0 8px;font-weight:700}
.dd h3{margin:8px 0 4px;font:800 1rem/1.4 var(--head);color:var(--text-accent)}
.dd ul{list-style:none;margin:0;padding:0}
.dd li{display:flex;gap:12px;padding:6px 0;border-top:1px solid var(--line);line-height:1.4}
.dd li time{flex:none;min-width:5.6em;font-weight:800}
.nums{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 14px}
.nums>b{font:800 1.1rem/1.5 var(--head)}
.nums ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;list-style:none;margin:6px 0 0;padding:0}
.nums a{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;color:var(--ink);text-decoration:none;line-height:1.35}
.nums a strong{flex:none;min-width:3.4em;font:800 1.5rem/1.3 var(--head);color:var(--text-accent)}
.nums a span{flex:1;font-weight:700}
.nums a i{flex:none;font-style:normal}
.nums p{margin:8px 0 0;font-size:.72rem;color:var(--muted);text-align:right}
.nums p a{display:inline;border:0;padding:0;color:inherit;text-decoration:underline}
.tile{display:flex;flex-direction:column;min-width:0;padding:0;overflow:hidden;border:2px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink);text-align:center;text-decoration:none;font:inherit;cursor:pointer;transition:transform .2s,border-color .2s}
.tile:active{transform:scale(.97)}
.tile[aria-expanded=true]{border-color:#e0b252;box-shadow:0 0 0 3px rgba(224,178,82,.35)}
.tile svg{display:block;width:100%;height:auto;aspect-ratio:4/3}
.tile b{display:block;padding:5px 4px 0;font:800 clamp(1.02rem,4.5vw,1.4rem)/1.4 var(--head);white-space:nowrap}
.tile small{display:flex;align-items:center;justify-content:center;min-height:2.8em;padding:0 5px 6px;font-size:clamp(.8rem,3.4vw,1rem);font-weight:800;line-height:1.35;color:var(--text-accent);animation:tile-flash 1.6s ease-in-out infinite}
.tile .line{animation:tile-line 1s ease}
.tile .ring{animation:tile-ring 6s ease-in-out infinite;transform-origin:60px 40px}
.tile .rays{animation:tile-spin 14s linear infinite;transform-origin:76px 34px}
.tile .near{animation:tile-drift 5s ease-in-out infinite}
.tile .far{animation:tile-drift 7s ease-in-out infinite reverse}
.tile .drop{animation:tile-rain 1.1s linear infinite;opacity:0}
.tile .shake{animation:tile-shake 1.8s ease-in-out infinite;transform-origin:60px 30px}
.tile .wave{animation:tile-wave 1.8s ease-out infinite;opacity:0}
.tile .w2{animation-delay:.25s}
.tile .beat{animation:tile-beat 1.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.tile .swing{animation:tile-swing 2.4s ease-in-out infinite;transform-origin:60px 9px}
.tile .twinkle{animation:tile-wave 1.6s ease-in-out infinite}
.tile .flag{animation:tile-flag 1.2s ease-in-out infinite;transform-origin:60px 6px}
.tile .pillars rect:nth-child(-n+4){animation:tile-rise 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom}
.tile .pillars rect:nth-child(2){animation-delay:.15s}.tile .pillars rect:nth-child(3){animation-delay:.3s}.tile .pillars rect:nth-child(4){animation-delay:.45s}
@keyframes tile-shake{0%,40%,100%{transform:rotate(0)}5%,15%,25%,35%{transform:rotate(-11deg)}10%,20%,30%{transform:rotate(11deg)}}
@keyframes tile-wave{0%,100%{opacity:0}30%,60%{opacity:1}}
@keyframes tile-beat{50%{transform:scale(1.18)}}
@keyframes tile-swing{25%{transform:rotate(6deg)}75%{transform:rotate(-6deg)}}
@keyframes tile-flag{50%{transform:skewY(9deg) scaleX(.86)}}
@keyframes tile-rise{0%{transform:scaleY(.25)}30%,100%{transform:scaleY(1)}}
.tile .cell{animation:tile-cell 2.7s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes tile-cell{0%,30%,100%{transform:scale(1);filter:none}12%{transform:scale(1.18);filter:brightness(1.9)}}
@keyframes tile-spin{to{transform:rotate(360deg)}}
@keyframes tile-drift{50%{transform:translateX(9px)}}
@keyframes tile-rain{0%{opacity:0;transform:translateY(-6px)}40%{opacity:1}100%{opacity:0;transform:translateY(8px)}}
@keyframes tile-flash{50%{opacity:.3}}
@keyframes tile-line{from{opacity:0}}
@keyframes tile-ring{0%,80%,100%{transform:rotate(0)}86%{transform:rotate(-8deg)}93%{transform:rotate(6deg)}}
@media (prefers-reduced-motion:reduce){.tile,.tile small,.tile .line,.tile .ring,.tile .rays,.tile .near,.tile .far,.tile .drop,.tile .shake,.tile .wave,.tile .beat,.tile .swing,.tile .twinkle,.tile .flag,.tile .pillars rect,.tile .cell{animation:none!important;transition:none}}`;
  document.head.append(style);

  const box = document.createElement("div");
  box.className = "wrap widgets";
  document.getElementById("ticker").after(box);
  const tiles = document.createElement("div");
  tiles.className = "tiles";
  box.append(tiles);

  // drawn covers, so there is no picture to download
  const COVERS = {
    nums: `<rect width="120" height="90" fill="#b90526"/><g fill="none" stroke="#ffd878" stroke-width="2.5" stroke-linecap="round"><path class="wave" d="M83 17a16 16 0 0 1 0 22"/><path class="wave w2" d="M90 11a26 26 0 0 1 0 34"/><path class="wave" d="M37 17a16 16 0 0 0 0 22"/><path class="wave w2" d="M30 11a26 26 0 0 0 0 34"/></g><g class="shake"><path transform="translate(40 8) scale(1.7)" fill="#fff" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.200-2.200c.3-.3.7-.4 1-.2 1.100.4 2.300.6 3.600.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.500c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.3 0 .7-.2 1z"/></g><text class="beat" x="60" y="77" font-family="sans-serif" font-weight="800" font-size="24" text-anchor="middle" fill="#ffd878">112</text>`,
    wx: `<rect width="120" height="90" fill="#2f7fc1"/><g class="rays" fill="#ffd24a"><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(0 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(45 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(90 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(135 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(180 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(225 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(270 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(315 76 34)"/></g><circle cx="76" cy="34" r="19" fill="#ffd24a"/><g class="far" fill="#cfe4f5"><path transform="translate(62 2) scale(.5)" d="M28 70a15 15 0 0 1 4-29 20 20 0 0 1 38-2 16 16 0 0 1 2 31z"/></g><g stroke="#bfe3ff" stroke-width="3" stroke-linecap="round"><path class="drop" style="animation-delay:0.00s" d="M36 72l-3 8"/><path class="drop" style="animation-delay:0.35s" d="M50 72l-3 8"/><path class="drop" style="animation-delay:0.70s" d="M64 72l-3 8"/></g><path class="near" d="M28 70a15 15 0 0 1 4-29 20 20 0 0 1 38-2 16 16 0 0 1 2 31z" fill="#fff"/>`,
    send: `<rect width="120" height="90" fill="#128c4a"/><g class="ring"><g transform="translate(30 15) scale(2.5)"><path fill="#25d366" stroke="#fff" stroke-width="1.6" d="M3.5 20.5l1.3-4.4a8.5 8.5 0 1 1 3.2 3.2z"/><path fill="#fff" d="M9 7.5c.4 0 .7 0 .9.5l.8 1.9-.8 1.1c.8 1.6 1.9 2.7 3.6 3.5l.9-1.1 2 .9c0 1.2-.9 2.1-2.1 2.1-3.3-.2-7.1-4-7.1-6.9 0-.9.8-2 1.8-2z"/></g></g>`,
    ank: `<rect width="120" height="90" fill="#4a0a1c"/><g font-family="sans-serif" font-weight="800" font-size="16" text-anchor="middle"><g class="cell" style="animation-delay:0.9s"><rect x="25" y="9" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="36" y="26" fill="#ffd878">4</text></g><g class="cell" style="animation-delay:2.4s"><rect x="49" y="9" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="60" y="26" fill="#ffd878">9</text></g><g class="cell" style="animation-delay:0.3s"><rect x="73" y="9" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="84" y="26" fill="#ffd878">2</text></g><g class="cell" style="animation-delay:0.6s"><rect x="25" y="34" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="36" y="51" fill="#ffd878">3</text></g><g class="cell" style="animation-delay:1.2s"><rect x="49" y="34" width="22" height="23" rx="5" fill="#e0b252" stroke="#e0b252" stroke-width="1"/><text x="60" y="51" fill="#3b0816">5</text></g><g class="cell" style="animation-delay:1.8s"><rect x="73" y="34" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="84" y="51" fill="#ffd878">7</text></g><g class="cell" style="animation-delay:2.1s"><rect x="25" y="59" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="36" y="76" fill="#ffd878">8</text></g><g class="cell" style="animation-delay:0.0s"><rect x="49" y="59" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="60" y="76" fill="#ffd878">1</text></g><g class="cell" style="animation-delay:1.5s"><rect x="73" y="59" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="84" y="76" fill="#ffd878">6</text></g></g><g fill="#ffd878"><path class="twinkle" d="M11 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path class="twinkle w2" d="M108 58l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/><circle class="twinkle w2" cx="106" cy="20" r="2"/><circle class="twinkle" cx="14" cy="70" r="2"/></g>`,
  };
  const tile = (el, kind, title, order) => {
    el.className = `tile ${kind}-tile`;
    el.style.order = order;
    el.innerHTML = `<svg viewBox="0 0 120 90" aria-hidden="true">${COVERS[kind]}</svg><b>${title}</b><small></small>`;
    tiles.append(el);
    return el.querySelector("small");
  };
  // a button that opens its panel under the row, one at a time
  const opens = [];
  const opener = (kind, title, order, panel) => {
    const button = document.createElement("button");
    button.type = "button";
    const note = tile(button, kind, title, order);
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    opens.push([button, panel]);
    button.addEventListener("click", () => {
      const show = panel.hidden;
      for (const [b, p] of opens) {
        p.hidden = !(show && p === panel);
        b.setAttribute("aria-expanded", String(!p.hidden));
      }
    });
    return note;
  };

  const icon = (code = "") => code.includes("thunder") ? "⛈️" : /rain|sleet|shower/.test(code) ? "🌧️"
    : code.startsWith("fog") ? "🌫️" : code.startsWith("cloudy") ? "☁️" : code.startsWith("partlycloudy") ? "⛅"
    : code.endsWith("night") ? "🌙" : "☀️";

  const saved = (name) => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };

  async function forecast(lat, lon) {
    const name = `wx2:${lat},${lon}`;
    let kept = saved(name);
    if (!kept || Date.now() - kept.at > KEEP) {
      try {
        const reply = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`);
        if (!reply.ok) throw new Error(reply.status);
        const hours = (await reply.json()).properties.timeseries.slice(0, 30).map((t) => ({
          time: Date.parse(t.time), temp: t.data.instant.details.air_temperature,
          code: t.data.next_1_hours?.summary.symbol_code,
        }));
        kept = { at: Date.now(), hours };
        try { localStorage.setItem(name, JSON.stringify(kept)); } catch {}
      } catch {}
    }
    // the hour we are in; an old copy with no hour that close is not shown
    const now = kept?.hours.findLast((h) => h.time <= Date.now()) || kept?.hours[0];
    if (!now || Math.abs(Date.now() - now.time) >= 2 * 3600000) return null;
    return { ...now, day: kept.hours.filter((h) => h.time > now.time && h.time <= now.time + 24 * 3600000) };
  }

  const words = (code = "") => code.includes("thunder") ? "आंधी-बारिश" : /sleet|shower|rain/.test(code) ? "बारिश"
    : code.startsWith("fog") ? "कोहरा" : code.startsWith("cloudy") ? "बादल" : code.startsWith("partlycloudy") ? "आंशिक बादल" : "आसमान साफ़";

  const wx = document.createElement("section");
  wx.className = "wx";
  wx.hidden = true;
  wx.setAttribute("aria-label", "मौसम");
  wx.innerHTML = `<div class="wx-head"><b>आज का मौसम</b><a href="https://www.met.no/en" target="_blank" rel="noopener">स्रोत: MET Norway</a></div><div class="wx-body"></div><p class="wx-ask"><button type="button"></button></p>`;
  box.append(wx);
  const wxNote = opener("wx", "मौसम", 1, wx);
  wxNote.textContent = "आज का हाल";
  const body = wx.querySelector(".wx-body"), button = wx.querySelector("button");
  let here = false;

  async function cities() {
    const all = await Promise.all(CITIES.map(async ([city, lat, lon]) => [city, await forecast(lat, lon)]));
    const cards = all.filter(([, w]) => w).map(([city, w]) =>
      `<li><span>${city}</span><i aria-hidden="true">${icon(w.code)}</i><strong>${Math.round(w.temp)}°</strong></li>`);
    if (!cards.length) return;
    here = false;
    body.innerHTML = `<ul>${cards.join("")}</ul>`;
    button.textContent = "📍 मेरी जगह का मौसम";
    const [city, w] = all.find(([, w]) => w);
    wxNote.textContent = `${city} ${Math.round(w.temp)}°`;
  }

  // the reader's own spot, only after they tap the button; rounded to about a kilometre
  function mine(failed) {
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const lat = +coords.latitude.toFixed(2), lon = +coords.longitude.toFixed(2);
      const w = await forecast(lat, lon);
      if (!w) return failed();
      const far = ([, a, o]) => (a - lat) ** 2 + ((o - lon) * Math.cos(lat * Math.PI / 180)) ** 2;
      const town = TOWNS.reduce((best, t) => (far(t) < far(best) ? t : best));
      // within about 10 km it is that town; within about 110 km, near it
      const place = far(town) < 0.01 ? town[0] : far(town) < 1 ? `${town[0]} के पास` : "";
      const name = place || "आपकी जगह";
      here = true;
      body.innerHTML = `<div class="wx-here"><i aria-hidden="true">${icon(w.code)}</i><strong>${Math.round(w.temp)}°</strong><span>📍 ${name}<small>${words(w.code)}</small></span></div>`;
      if (w.day.length) {
        const temps = w.day.map((h) => h.temp);
        const clock = (time) => { const h = new Date(time + 19800000).getUTCHours(); return `${h < 5 || h >= 20 ? "रात" : h < 12 ? "सुबह" : h < 16 ? "दोपहर" : "शाम"} ${h % 12 || 12} बजे`; };
        const steps = w.day.filter((_, i) => i % 3 === 2).map((h) =>
          `<li><span>${clock(h.time)}</span><i aria-hidden="true">${icon(h.code)}</i><strong>${Math.round(h.temp)}°</strong></li>`);
        body.insertAdjacentHTML("beforeend", `<p class="wx-day"><span>अगले 24 घंटे</span><span>अधिकतम ${Math.round(Math.max(...temps))}° · न्यूनतम ${Math.round(Math.min(...temps))}°</span></p><ul class="wx-hours">${steps.join("")}</ul>`);
      }
      button.textContent = "सभी शहर देखें";
      wxNote.textContent = `${place || "आपके यहाँ"} ${Math.round(w.temp)}°`;
      try { localStorage.setItem("wx-here", "1"); } catch {}
    }, failed, { maximumAge: 1800000, timeout: 10000 });
  }

  button.addEventListener("click", () => {
    if (here) {
      try { localStorage.removeItem("wx-here"); } catch {}
      cities();
      return;
    }
    button.textContent = "जगह देखी जा रही है…";
    mine(() => { button.textContent = "जगह नहीं मिली, फिर कोशिश करें"; });
  });

  let chosen = false;
  try { chosen = localStorage.getItem("wx-here") === "1"; } catch {}
  if (chosen) mine(cities);
  else cities();

  // इमरजेंसी नंबर्स: as listed on police.rajasthan.gov.in, checked 2 Jan 2027
  const nums = document.createElement("section");
  nums.className = "nums";
  nums.setAttribute("aria-label", "इमरजेंसी नंबर्स");
  const NUMBERS = [["112", "आपातकाल: पुलिस व मदद"], ["101", "फायर ब्रिगेड (दमकल)"], ["108", "आपातकालीन सेवा"], ["102", "एम्बुलेंस"],
    ["1090", "गरिमा हेल्पलाइन (महिला)"], ["1098", "चाइल्ड हेल्पलाइन"], ["1930", "साइबर ठगी की शिकायत"], ["181", "राजस्थान संपर्क (सरकारी शिकायत)"]];
  nums.innerHTML = `<b>इमरजेंसी नंबर्स</b><ul>${NUMBERS.map(([n, what]) => `<li><a href="tel:${n}"><strong>${n}</strong><span>${what}</span><i aria-hidden="true">📞</i></a></li>`).join("")}</ul><p>स्रोत: <a href="https://police.rajasthan.gov.in/" target="_blank" rel="noopener">राजस्थान पुलिस</a></p>`;
  box.append(nums);
  opener("nums", "इमरजेंसी नंबर्स", 4, nums).textContent = "एक टैप में कॉल";

  // आज का दिन: the date, sunrise and sunset at Banswara, fixed national days, and the desk's approved dates
  const DAYS = { "1-9": "प्रवासी भारतीय दिवस", "1-10": "विश्व हिंदी दिवस", "1-12": "राष्ट्रीय युवा दिवस", "1-15": "सेना दिवस", "1-23": "पराक्रम दिवस",
    "1-24": "राष्ट्रीय बालिका दिवस", "1-25": "राष्ट्रीय मतदाता दिवस", "1-26": "गणतंत्र दिवस", "1-30": "शहीद दिवस", "2-4": "विश्व कैंसर दिवस", "2-28": "राष्ट्रीय विज्ञान दिवस",
    "3-8": "अंतरराष्ट्रीय महिला दिवस", "3-22": "विश्व जल दिवस", "3-23": "शहीद दिवस", "3-30": "राजस्थान दिवस", "4-7": "विश्व स्वास्थ्य दिवस", "4-14": "आंबेडकर जयंती",
    "4-22": "पृथ्वी दिवस", "5-1": "मज़दूर दिवस", "5-31": "तंबाकू निषेध दिवस", "6-5": "विश्व पर्यावरण दिवस", "6-21": "अंतरराष्ट्रीय योग दिवस", "7-1": "डॉक्टर्स डे",
    "7-11": "विश्व जनसंख्या दिवस", "8-9": "विश्व आदिवासी दिवस", "8-15": "स्वतंत्रता दिवस", "8-29": "राष्ट्रीय खेल दिवस", "9-5": "शिक्षक दिवस", "9-14": "हिंदी दिवस",
    "10-2": "गांधी जयंती", "10-31": "राष्ट्रीय एकता दिवस", "11-14": "बाल दिवस", "11-26": "संविधान दिवस", "12-1": "विश्व एड्स दिवस", "12-10": "मानवाधिकार दिवस",
    "2-21": "अंतरराष्ट्रीय मातृभाषा दिवस", "4-18": "विश्व धरोहर दिवस", "6-26": "नशा निरोध दिवस", "9-8": "विश्व साक्षरता दिवस", "11-7": "राष्ट्रीय कैंसर जागरूकता दिवस",
    "11-10": "राष्ट्रीय शिक्षा दिवस", "12-2": "राष्ट्रीय प्रदूषण नियंत्रण दिवस", "12-14": "राष्ट्रीय ऊर्जा संरक्षण दिवस", "12-26": "वीर बाल दिवस" };
  // today's date in India, whatever the reader's clock zone
  const ist = new Date(Date.now() + 19800000);
  const [Y, M, D] = [ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()];
  // the standard sunrise equation, good to a couple of minutes
  function sun(lat, lon) {
    const rad = Math.PI / 180;
    const n = Math.round(Date.UTC(Y, M, D, 12) / 86400000 + 2440587.5 - 2451545);
    const j = n - lon / 360;
    const g = (357.5291 + 0.98560028 * j) % 360;
    const c = 1.9148 * Math.sin(g * rad) + 0.02 * Math.sin(2 * g * rad) + 0.0003 * Math.sin(3 * g * rad);
    const l = (g + c + 282.9372) % 360;
    const noon = 2451545 + j + 0.0053 * Math.sin(g * rad) - 0.0069 * Math.sin(2 * l * rad);
    const dec = Math.asin(Math.sin(l * rad) * Math.sin(23.44 * rad));
    const half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad / 360;
    return [noon - half, noon + half].map((jd) => {
      const t = new Date((jd - 2440587.5) * 86400000 + 19800000);
      return `${t.getUTCHours() % 12 || 12}:${String(t.getUTCMinutes()).padStart(2, "0")}`;
    });
  }
  COVERS.day = `<rect width="120" height="90" fill="#22272e"/><g class="swing"><rect x="31" y="12" width="58" height="68" rx="8" fill="#fff"/><path d="M31 20a8 8 0 0 1 8-8h42a8 8 0 0 1 8 8v8H31z" fill="#b90526"/><g fill="#e0b252"><rect x="43" y="6" width="5" height="13" rx="2.5"/><rect x="72" y="6" width="5" height="13" rx="2.5"/></g><text x="60" y="66" font-family="sans-serif" font-weight="800" font-size="34" text-anchor="middle" fill="#22272e">${D}</text></g><g fill="#ffd878"><path class="twinkle" d="M16 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path class="twinkle w2" d="M104 54l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>`;
  const dd = document.createElement("section");
  dd.className = "dd";
  dd.setAttribute("aria-label", "आज का दिन");
  const [rise, set] = sun(23.5461, 74.435);
  const full = new Intl.DateTimeFormat("hi-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  dd.innerHTML = `<b>${full}</b><p class="dd-sun"><span>🌅 सूर्योदय ${rise}</span><span>🌇 सूर्यास्त ${set}</span><span>📍 बांसवाड़ा</span></p><div></div>`;
  box.append(dd);
  opener("day", "आज का दिन", 5, dd).textContent = DAYS[`${M + 1}-${D}`] || `${D} ${MONTHS[M]}`;
  const row = (when, text) => el("li", {}, el("time", { textContent: when }), el("span", { textContent: text }));
  (async () => {
    let x = {};
    try { x = await fetchJson("data/extras.json"); } catch {}
    const today = Date.UTC(Y, M, D);
    const list = (Array.isArray(x.dates) ? x.dates : []).filter((i) => i && i.approved === true && typeof i.text === "string").map((i) => {
      const at = when(i.when, x.digest);
      if (!at) return null;
      const month = MONTHS.indexOf(at.month), first = +at.day.split("-")[0];
      return { text: i.text, label: `${at.day} ${at.month}`, from: Date.UTC(at.end.getFullYear(), month, first), to: Date.UTC(at.end.getFullYear(), month, at.end.getDate()) };
    }).filter((i) => i && i.to >= today);
    // national days in the coming six weeks
    for (let n = 0; n < 42; n++) {
      const t = new Date(today + n * 86400000), name = DAYS[`${t.getUTCMonth() + 1}-${t.getUTCDate()}`];
      if (name) list.push({ text: name, label: `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`, from: +t, to: +t });
    }
    list.sort((a, b) => a.from - b.from);
    const part = dd.lastElementChild;
    for (const [title, items] of [["आज", list.filter((i) => i.from <= today)], ["आने वाले दिन", list.filter((i) => i.from > today).slice(0, 5)]]) {
      if (items.length) part.append(el("h3", { textContent: title }), el("ul", {}, ...items.map((i) => row(i.label, i.text))));
    }
  })();

  // सरकारी सेवाएँ: official pages only, each one opened and checked on 2 Jan 2027
  const SERVICES = [["बिजली (अजमेर डिस्कॉम)", "energy.rajasthan.gov.in/avvnl", "bolt"], ["जन आधार", "janaadhaar.rajasthan.gov.in", "janaadhaar.png"], ["राशन (खाद्य विभाग)", "food.rajasthan.gov.in", "grain"],
    ["जमाबंदी (अपना खाता)", "apnakhata.rajasthan.gov.in", "apnakhata.png"], ["ई-मित्र", "emitra.rajasthan.gov.in", "emitra.ico"], ["SSO लॉगिन", "sso.rajasthan.gov.in", "sso.png"],
    ["शिकायत (राजस्थान संपर्क)", "sampark.rajasthan.gov.in", "sampark.png"], ["बोर्ड परीक्षा व परिणाम", "rajeduboard.rajasthan.gov.in", "cap"], ["भर्ती: कर्मचारी चयन बोर्ड", "rssb.rajasthan.gov.in", "rssb.png"],
    ["भर्ती: लोक सेवा आयोग", "rpsc.rajasthan.gov.in", "rpsc.png"], ["मतदाता सेवा", "voters.eci.gov.in", "voters.png"]];
  // logos are the departments' own, copied from their sites; three have none and get a drawing
  const DRAWN = { bolt: '<path fill="#e09100" d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
    grain: '<path fill="#8a6a2f" d="M8 3h8l-2 4h-4zM10 8h4c4 3 6 6 6 9 0 3-2 4-8 4s-8-1-8-4c0-3 2-6 6-9z"/>',
    cap: '<path fill="#1f4f8f" d="M12 4 1 9l11 5 9-4.100V17h2V9zM5 13v4c2 3 12 3 14 0v-4l-7 3.200z"/>' };
  const mark = (logo) => DRAWN[logo] ? `<svg viewBox="0 0 24 24">${DRAWN[logo]}</svg>` : `<img src="assets/logos/${logo}" alt="" loading="lazy">`;
  const gov = document.createElement("section");
  gov.className = "nums";
  gov.setAttribute("aria-label", "सरकारी सेवाएँ");
  gov.innerHTML = `<b>सरकारी सेवाएँ</b><ul class="gov">${SERVICES.map(([what, url, logo]) => `<li><a href="https://${url}" target="_blank" rel="noopener"><u aria-hidden="true">${mark(logo)}</u><span>${what}</span><i aria-hidden="true">↗</i></a></li>`).join("")}</ul><p>सभी लिंक सरकारी वेबसाइट पर खुलते हैं</p>`;
  COVERS.gov = `<rect width="120" height="90" fill="#1f6f5f"/><g fill="#fff"><path d="M60 12 96 30H24z"/></g><path d="M60 12V2" stroke="#fff" stroke-width="1.5"/><g class="flag"><path d="M60 2h17l-4 4.5 4 4.5H60z" fill="#e0b252"/></g><g class="pillars" fill="#fff"><rect x="30" y="34" width="8" height="30"/><rect x="47" y="34" width="8" height="30"/><rect x="65" y="34" width="8" height="30"/><rect x="82" y="34" width="8" height="30"/><rect x="26" y="66" width="68" height="6"/><rect x="21" y="75" width="78" height="6"/></g><circle class="beat" cx="60" cy="24" r="4" fill="#e0b252"/>`;
  box.append(gov);
  opener("gov", "सरकारी सेवाएँ", 6, gov).textContent = "सीधे लिंक";

  // Goldybana Sunday Poll: one question from data/poll.json; votes are totalled by workers/poll. Hidden until that has an address.
  const POLL_API = "https://bbc-poll.bharatbeyond.workers.dev/";
  (async () => {
    if (!POLL_API) return;
    const archive = async (past, preview) => {
      const list = document.getElementById("polls-list");
      if (!past.length || !list) return;
      document.getElementById("polls-link").hidden = false;
      for (const p of [...past].reverse()) {
        let counts = null;
        if (preview) counts = [12, 7, 21, 10]; // sample numbers, only for the check view
        else try { counts = (await (await fetch(`${POLL_API}?poll=${p.id}`)).json()).counts; } catch {}
        const total = (counts || []).reduce((a, b) => a + b, 0), best = Math.max(0, ...(counts || []));
        const rows = p.options.map((text, i) => {
          const share = total ? Math.round((counts[i] || 0) * 100 / total) : 0;
          return el("li", { className: best && counts[i] === best ? "won" : "" },
            p.images?.[i] ? el("img", { src: p.images[i], alt: "", loading: "lazy" }) : el("i"),
            el("span", { textContent: p.optionsEn?.[i] ? `${text} / ${p.optionsEn[i]}` : text }),
            el("b", { textContent: total ? `${share}%` : "" }), el("em", { style: `width:${share}%` }));
        });
        const date = new Date(`${p.date}T12:00:00+05:30`).toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
        list.append(el("article", { className: "poll-past" }, el("time", { textContent: preview ? `${date} · नमूना आँकड़े` : date }),
          el("h3", { textContent: p.question }), el("ul", {}, ...rows),
          el("p", { textContent: total ? `कुल वोट: ${total}` : counts ? "कोई वोट नहीं आया" : "नतीजा अभी नहीं मिल सका" })));
      }
    };
    // Sunday only, India time: voting from 10 AM to 2 PM, then the result for the rest of the day
    const ist = new Date(Date.now() + 19800000), hour = ist.getUTCHours();
    // on this computer only, ?poll=open shows it on any day, to check how it looks
    const check = location.hostname === "localhost" && new URLSearchParams(location.search).get("poll") === "open";
    const today = ist.toISOString().slice(0, 10);
    const closed = !check && hour >= 14;
    let q, counts = [];
    try {
      const polls = await fetchJson("data/polls.json");
      // finished polls move to the पोल tab once their Sunday is over (?poll=past shows that on this computer)
      const preview = location.hostname === "localhost" && new URLSearchParams(location.search).get("poll") === "past";
      archive(polls.filter((p) => preview || p.date < today), preview);
      q = check ? polls[polls.length - 1] : polls.find((p) => p.date === today);
      if (!q || (!check && hour < 10) || preview) return;
      if (closed) {
        counts = (await (await fetch(`${POLL_API}?poll=${q.id}`)).json()).counts;
        if (!Array.isArray(counts)) return;
      }
    } catch { return; }
    const key = `poll:${q.id}`;
    let mine = check ? null : saved(key);
    const poll = document.createElement("section");
    poll.className = "poll";
    poll.id = "poll";
    const list = el("ul"), note = el("span");
    const total = counts.reduce((a, b) => a + b, 0), best = Math.max(0, ...counts);
    const percent = (i) => (total ? Math.round((counts[i] || 0) * 100 / total) : 0);
    const winners = q.options.filter((_, i) => best && counts[i] === best).join(", ");
    const message = closed
      ? `🗳️ Goldybana Sunday Poll: नतीजा\n${q.question}\n${q.options.map((text, i) => `${text}: ${percent(i)}%`).join("\n")}\nकुल वोट: ${total}\nhttps://bharatbeyond.news/#poll`
      : `🗳️ Goldybana Sunday Poll\n${q.question}\n${q.questionEn || ""}\nआज दोपहर 2 बजे तक वोट करें: https://bharatbeyond.news/#poll`;
    const send = el("a", { target: "_blank", rel: "noopener", textContent: closed ? "नतीजा WhatsApp पर भेजें" : "WhatsApp पर शेयर करें",
      href: `https://wa.me/?text=${encodeURIComponent(message)}` });
    const draw = () => {
      const picked = Boolean(q.images) && !closed && mine !== null;
      list.classList.toggle("picked", picked);
      const choose = list.parentNode?.querySelector(".poll-choose");
      if (choose) choose.hidden = picked;
      [...list.children].forEach((li, i) => {
        li.classList.toggle("me", mine === i);
        const button = li.firstChild;
        button.disabled = closed || mine !== null;
        button.setAttribute("aria-pressed", String(closed ? best > 0 && counts[i] === best : mine === i));
        const picture = button.querySelector("img");
        if (picture) {
          picture.src = q.sorry?.[i] && mine === i ? q.sorry[i] : q.images[i];
          button.classList.toggle("sorry", mine === i);
        }
        button.children[0].style.width = closed ? `${percent(i)}%` : "0";
        button.lastChild.textContent = closed ? `${percent(i)}%` : "";
      });
      note.textContent = closed ? (total ? `🏆 ${winners} · कुल वोट: ${total}` : "इस बार कोई वोट नहीं आया")
        : mine === null ? "दोपहर 2 बजे तक अपना जवाब चुनें" : "धन्यवाद! नतीजा दोपहर 2 बजे";
    };
    list.classList.toggle("pics", Boolean(q.images));
    (q.sorry || []).forEach((src) => { new Image().src = src; });
    q.options.forEach((text, i) => {
      const button = el("button", { type: "button" }, el("i"), el("span", { textContent: q.optionsEn?.[i] ? `${text} / ${q.optionsEn[i]}` : text }), el("span"));
      if (q.images?.[i]) button.insertBefore(el("img", { src: q.images[i], alt: "" }), button.children[1]);
      button.onclick = async () => {
        button.disabled = true;
        try {
          if (!check) { // the check view on this computer only shows what picking looks like; nothing is counted
            const reply = await fetch(POLL_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ poll: q.id, choice: i }) });
            if (!reply.ok) throw new Error(reply.status);
            try { localStorage.setItem(key, String(i)); } catch {}
          }
          mine = i;
          draw();
        } catch { button.disabled = false; note.textContent = "वोट दर्ज नहीं हुआ, फिर कोशिश करें"; }
      };
      list.append(el("li", {}, button));
    });
    poll.append(el("h2", {}, el("img", { src: "assets/poll/logo.svg", alt: "Goldybana Sunday Poll", width: 320, height: 120 }), el("span", { textContent: closed ? "🏆 नतीजा" : "🗳️ आज दोपहर 2 बजे तक वोट करें" })), el("h3", { textContent: q.question }, el("small", { textContent: q.questionEn || "", lang: "en" })), list);
    if (!closed) list.before(el("p", { className: "poll-choose", textContent: "👇 चुनें / Choose 👇" }));
    poll.prepend(el("div", { className: "poll-top" }, poll.children[0], poll.children[1]));
    // every poll has a box for the reader's own idea; it goes to the desk only, once from each phone
    if (!closed) {
      const form = el("form"), text = el("textarea", { id: "poll-idea", rows: 2, maxLength: 300, required: true, placeholder: "यहाँ लिखें… (नाम या नंबर न लिखें)" });
      const button = el("button", { type: "submit", textContent: "सुझाव भेजें" });
      const thanks = () => form.replaceChildren(el("label", { textContent: "✅ आपका सुझाव हम तक पहुँच गया। धन्यवाद!" }));
      form.append(el("label", { htmlFor: "poll-idea", textContent: "✍️ अपना सुझाव लिखें" }), text, button);
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!text.value.trim()) return;
        button.disabled = true;
        try {
          const reply = await fetch(POLL_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ poll: q.id, text: text.value }) });
          if (!reply.ok) throw new Error(reply.status);
          try { localStorage.setItem(`${key}:idea`, "1"); } catch {}
          thanks();
        } catch { button.disabled = false; button.textContent = "नहीं पहुँचा, फिर भेजें"; }
      };
      if (saved(`${key}:idea`)) thanks();
      poll.append(form);
    }
    // the time left, beside the note; at 2 PM the page reloads to show the result
    const left = el("b", { className: "poll-left" });
    if (!closed) {
      const tick = () => {
        const s = Math.ceil(((14 * 3600000 - ((Date.now() + 19800000) % 86400000) + 86400000) % 86400000) / 1000);
        left.textContent = `⏳ ${[s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":")}`;
        if (s <= 1 && !check) { clearInterval(timer); setTimeout(() => location.reload(), 2000); }
      };
      const timer = setInterval(tick, 1000);
      tick();
    }
    poll.append(el("p", {}, el("span", {}, note, " ", left), send));
    box.append(poll);
    draw();
    if (location.hash === "#poll") poll.scrollIntoView();
  })();

  // अंक ज्योतिष: the number of today's date against the reader's मूलांक, by the planets' traditional friendships.
  // The lines below are our own.
  (() => {
    const PLANET = ["", "सूर्य", "चंद्र", "गुरु", "राहु", "बुध", "शुक्र", "केतु", "शनि", "मंगल"];
    // राहु is read like शनि, and केतु like मंगल
    const AS = [0, 1, 2, 3, 8, 5, 6, 9, 8, 9];
    const FRIENDS = { 1: [2, 3, 9], 2: [1, 5], 3: [1, 2, 9], 5: [1, 6], 6: [5, 8], 8: [5, 6], 9: [1, 2, 3] };
    const FOES = { 1: [6, 8], 2: [], 3: [5, 6], 5: [2], 6: [1, 2], 8: [1, 2, 9], 9: [5] };
    const LINES = {
      1: ["पहल करने का दिन है। जो बात टलती आ रही थी, आज शुरू करें।", "काम सामान्य रफ़्तार से चलेगा। अपनी योजना पर टिके रहें।", "अहं को आड़े न आने दें। सलाह सुनकर ही फ़ैसला लें।"],
      2: ["रिश्तों में मिठास रहेगी। मन की बात कहने के लिए अच्छा दिन है।", "शांत दिन है। घर और रोज़ के कामों पर ध्यान दें।", "मन जल्दी विचलित हो सकता है। भावुक होकर निर्णय न लें।"],
      3: ["सीखने-सिखाने के लिए बढ़िया दिन। आपकी बात ध्यान से सुनी जाएगी।", "नियमित काम निपटाएँ। नया वादा सोच-समझकर करें।", "बिना माँगे सलाह देने से बचें। धैर्य रखना बेहतर रहेगा।"],
      4: ["अटका काम आगे बढ़ सकता है। नया तरीका आज़माएँ।", "दिन संतुलित है। काग़ज़ी काम व्यवस्थित कर लें।", "अचानक बदलाव परेशान कर सकते हैं। हर जानकारी दोबारा जाँचें।"],
      5: ["बातचीत और मेलजोल से फ़ायदा होगा। संपर्क बढ़ाएँ।", "दिन ठीक रहेगा। एक समय में एक ही काम करें।", "जल्दबाज़ी में बोली बात भारी पड़ सकती है। ठहरकर जवाब दें।"],
      6: ["परिवार और मित्रों के साथ अच्छा समय। रचनात्मक काम में मन लगेगा।", "हल्का-फुल्का दिन है। छोटे सुखों का आनंद लें।", "खर्च पर नज़र रखें। दिखावे से दूर रहें।"],
      7: ["एकाग्रता अच्छी रहेगी। पढ़ाई और गहन काम के लिए उपयुक्त दिन।", "सामान्य दिन। थोड़ा समय अपने लिए निकालें।", "छोटी बात पर उलझने से बचें। शांत रहना ही समझदारी है।"],
      8: ["मेहनत का फल दिख सकता है। ज़िम्मेदारी वाले काम हाथ में लें।", "धीरे पर लगातार चलें। नियम से काम करना लाभ देगा।", "काम में देरी हो सकती है। नया जोखिम आज टालें।"],
      9: ["ऊर्जा भरपूर रहेगी। कठिन काम आज निपटाएँ।", "दिन सामान्य है। अपनी ताक़त सही जगह लगाएँ।", "ग़ुस्से पर काबू रखें। वाहन सावधानी से चलाएँ।"],
    };
    // what the day's number stands for
    const THEME = ["", "शुरुआत और पहल", "मेलजोल और मन की बात", "ज्ञान और सलाह", "बदलाव और नए तरीके", "संवाद और यात्रा", "घर, सुंदरता और रिश्ते", "चिंतन, शोध और शांत काम", "मेहनत, अनुशासन और धैर्य", "साहस और ऊर्जा"];
    const DAY_WORD = ["अनुकूल दिन", "सामान्य दिन", "संभलकर चलने का दिन"];
    // people born on the same numbers; photos from Wikimedia Commons: [name, born, picture, its page, credit]
    const PEOPLE = {
      1: [["सुनील गावस्कर", "10 जुलाई", "https://upload.wikimedia.org/wikipedia/commons/3/3d/Anu_Ranjan%2C_Amruta_Fadnavis%2C_Sunil_Gavaskar%2C_Shashi_Ranjan_graces_the_Gr8_Beti_event_%2802%29_%28cropped_-_Gavaskar%29.jpg", "https://commons.wikimedia.org/wiki/File:Anu_Ranjan,_Amruta_Fadnavis,_Sunil_Gavaskar,_Shashi_Ranjan_graces_the_Gr8_Beti_event_(02)_(cropped_-_Gavaskar).jpg", "Bollywood Hungama, CC BY 3.0"], ["रतन टाटा", "28 दिसंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Shri_Ratan_Naval_Tata.jpg/250px-Shri_Ratan_Naval_Tata.jpg", "https://commons.wikimedia.org/wiki/File:Shri_Ratan_Naval_Tata.jpg", "Universitätsarchiv St.Gallen | HSGN 028/01812, CC BY-SA 4.0"]],
      2: [["अमिताभ बच्चन", "11 अक्टूबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Indian_actor_Amitabh_Bachchan.jpg/250px-Indian_actor_Amitabh_Bachchan.jpg", "https://commons.wikimedia.org/wiki/File:Indian_actor_Amitabh_Bachchan.jpg", "Shrinivaskulkarni1388, CC BY-SA 4.0"], ["शाहरुख़ ख़ान", "2 नवंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Shah_Rukh_Khan_graces_the_launch_of_the_new_Santro2_%28cropped%29.jpg/250px-Shah_Rukh_Khan_graces_the_launch_of_the_new_Santro2_%28cropped%29.jpg", "https://commons.wikimedia.org/wiki/File:Shah_Rukh_Khan_graces_the_launch_of_the_new_Santro2_(cropped).jpg", "Bollywood Hungama, CC BY 3.0"]],
      3: [["रजनीकांत", "12 दिसंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Rajinikanth_at_Inauguration_of_MGR_Statue_%28cropped%29.jpg/250px-Rajinikanth_at_Inauguration_of_MGR_Statue_%28cropped%29.jpg", "https://commons.wikimedia.org/wiki/File:Rajinikanth_at_Inauguration_of_MGR_Statue_(cropped).jpg", "Dani Charles, Silverscreen Media Inc. (https://silverscreen.in), CC BY-SA 3.0"], ["युवराज सिंह", "12 दिसंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Yuvraj_Singh_appointed_as_Ulysse_Nardin_watch_brand_ambassador.jpeg/250px-Yuvraj_Singh_appointed_as_Ulysse_Nardin_watch_brand_ambassador.jpeg", "https://commons.wikimedia.org/wiki/File:Yuvraj_Singh_appointed_as_Ulysse_Nardin_watch_brand_ambassador.jpeg", "Bollywood Hungama, CC BY 3.0"]],
      4: [["सरदार पटेल", "31 अक्टूबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Sardar_patel_%28cropped%29.jpg/250px-Sardar_patel_%28cropped%29.jpg", "https://commons.wikimedia.org/wiki/File:Sardar_patel_(cropped).jpg", "Government of India work, Public domain"], ["किशोर कुमार", "4 अगस्त", "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Kishore_Kumar_2016_postcard_of_India_%28cropped%29.jpg/250px-Kishore_Kumar_2016_postcard_of_India_%28cropped%29.jpg", "https://commons.wikimedia.org/wiki/File:Kishore_Kumar_2016_postcard_of_India_(cropped).jpg", "India Post, Government of India, GODL-India"]],
      5: [["विराट कोहली", "5 नवंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Virat_Kohli_during_the_India_vs_Aus_4th_Test_match_at_Narendra_Modi_Stadium_on_09_March_2023.jpg/250px-Virat_Kohli_during_the_India_vs_Aus_4th_Test_match_at_Narendra_Modi_Stadium_on_09_March_2023.jpg", "https://commons.wikimedia.org/wiki/File:Virat_Kohli_during_the_India_vs_Aus_4th_Test_match_at_Narendra_Modi_Stadium_on_09_March_2023.jpg", "Prime Minister's Office (GODL-India), GODL-India"], ["आमिर ख़ान", "14 मार्च", "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Aamir_Khan_at_the_success_bash_of_Secret_Superstar.jpg/250px-Aamir_Khan_at_the_success_bash_of_Secret_Superstar.jpg", "https://commons.wikimedia.org/wiki/File:Aamir_Khan_at_the_success_bash_of_Secret_Superstar.jpg", "Bollywood Hungama, CC BY 3.0"]],
      6: [["सचिन तेंदुलकर", "24 अप्रैल", "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/The_cricket_legend_Sachin_Tendulkar_at_the_Oval_Maidan_in_Mumbai_During_the_Duke_and_Duchess_of_Cambridge_Visit%2826271019082%29.jpg/250px-The_cricket_legend_Sachin_Tendulkar_at_the_Oval_Maidan_in_Mumbai_During_the_Duke_and_Duchess_of_Cambridge_Visit%2826271019082%29.jpg", "https://commons.wikimedia.org/wiki/File:The_cricket_legend_Sachin_Tendulkar_at_the_Oval_Maidan_in_Mumbai_During_the_Duke_and_Duchess_of_Cambridge_Visit(26271019082).jpg", "British High Commission, New Delhi, CC BY-SA 2.0"], ["डॉ. कलाम", "15 अक्टूबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/A._P._J._Abdul_Kalam.jpg/250px-A._P._J._Abdul_Kalam.jpg", "https://commons.wikimedia.org/wiki/File:A._P._J._Abdul_Kalam.jpg", "Government of India, GODL-India"]],
      7: [["एम.एस. धोनी", "7 जुलाई", "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/MS_Dhoni_%28Prabhav_%2723_-_RiGI_2023%29.jpg/250px-MS_Dhoni_%28Prabhav_%2723_-_RiGI_2023%29.jpg", "https://commons.wikimedia.org/wiki/File:MS_Dhoni_(Prabhav_%2723_-_RiGI_2023).jpg", "RIGI, CC BY 3.0"], ["रवींद्रनाथ टैगोर", "7 मई", "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/1926_Rabindrath_Tagore.jpg/250px-1926_Rabindrath_Tagore.jpg", "https://commons.wikimedia.org/wiki/File:1926_Rabindrath_Tagore.jpg", "Georges Chevalier, CC BY 4.0"]],
      8: [["साइना नेहवाल", "17 मार्च", "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Ms._Saina_Nehwal%2C_Badminton_player_shares_her_inspirational_journey_with_the_audience_under_the_series_-_Her_Story_-_My_Story_at_Rashtrapati_Bhavan%2C_in_New_Delhi_on_July_11%2C_2024_%282%29.jpg/250px-thumbnail.jpg", "https://commons.wikimedia.org/wiki/File:Ms._Saina_Nehwal,_Badminton_player_shares_her_inspirational_journey_with_the_audience_under_the_series_-_Her_Story_-_My_Story_at_Rashtrapati_Bhavan,_in_New_Delhi_on_July_11,_2024_(2).jpg", "President's Secretariat (GODL-India), GODL-India"], ["अनिल कुंबले", "17 अक्टूबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Anil_Kumble_%281%29.jpg/250px-Anil_Kumble_%281%29.jpg", "https://commons.wikimedia.org/wiki/File:Anil_Kumble_(1).jpg", "CRICKETNEXT, CC BY 3.0"]],
      9: [["अक्षय कुमार", "9 सितंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Akshay-Kumar-snapped-at-Pitch-To-Get-Rich-press-conference-in-Bandra.jpg/250px-Akshay-Kumar-snapped-at-Pitch-To-Get-Rich-press-conference-in-Bandra.jpg", "https://commons.wikimedia.org/wiki/File:Akshay-Kumar-snapped-at-Pitch-To-Get-Rich-press-conference-in-Bandra.jpg", "Bollywood Hungama, CC BY 3.0"], ["सलमान ख़ान", "27 दिसंबर", "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Salman_Khan_in_2023_%281%29_%28cropped%29.jpg/250px-Salman_Khan_in_2023_%281%29_%28cropped%29.jpg", "https://commons.wikimedia.org/wiki/File:Salman_Khan_in_2023_(1)_(cropped).jpg", "Bollywood Hungama, CC BY 3.0"]],
    };
    // where each planet sits in assets/planets.png: [centre x, centre y, half width]
    const SKY = { 1: [282, 303, 36], 2: [446, 71, 31], 3: [119, 186, 30], 4: [118, 69, 41], 5: [283, 188, 30], 6: [447, 303, 30], 7: [434, 187, 36], 8: [118, 303, 43], 9: [286, 70, 31] };
    const CUT = { 7: "ketu", 8: "saturn" };
    const MOOD = [["शुभ", "#16834a"], ["सामान्य", "#8a6d1d"], ["सावधानी", "#b90526"]];
    const sum = (n) => (n > 9 ? sum([...String(n)].reduce((a, c) => a + +c, 0)) : n);
    const now = new Date(Date.now() + 19800000);  // India time
    const day = sum(+now.toISOString().slice(0, 10).replace(/-/g, ""));
    const mood = (mine) => {
      const a = AS[mine], b = AS[day];
      return a === b || FRIENDS[a].includes(b) ? 0 : FOES[a].includes(b) ? 2 : 1;
    };

    const css = document.createElement("style");
    css.textContent = `
.ank{order:3;border-radius:18px;padding:14px;color:#fff;background:radial-gradient(120% 90% at 100% 0,#8d1230,transparent 60%),linear-gradient(160deg,#4a0a1c,#24060f);border:1px solid #e0b252}
.ank-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ank-head b{display:block;font:800 1.3rem/1.4 var(--head);color:#ffd878}
.ank-head small{display:block;font-size:.8rem;color:#f2d9dd}
.ank-day{flex:none;width:58px;height:58px;border-radius:50%;background:linear-gradient(150deg,#ffe29a,#d99b2b);color:#3b0816;display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 1.5rem/1 var(--head);box-shadow:0 0 0 4px rgba(255,216,120,.22)}
.ank-day i{font:700 .6rem/1.2 var(--head);font-style:normal}
.ank-pick{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:12px;padding:4px;border-radius:14px;background:#e0b252}
.ank-pick button{display:grid;grid-template-columns:1fr auto;align-content:center;align-items:center;column-gap:4px;text-align:left;padding:8px 7px;border:2px solid transparent;border-radius:10px;background:var(--tint);color:var(--ink2);cursor:pointer;font:inherit;min-width:0}
.ank-pick [data-n="4"],.ank-pick [data-n="9"],.ank-pick [data-n="2"]{--tint:#e8dee8;--ink2:#3d1c57}
.ank-pick [data-n="3"],.ank-pick [data-n="5"],.ank-pick [data-n="7"]{--tint:#d3e7ec;--ink2:#0f3350}
.ank-pick [data-n="8"],.ank-pick [data-n="1"],.ank-pick [data-n="6"]{--tint:#f8d9b8;--ink2:#7c320c}
.ank-pick button b{grid-column:1;grid-row:1;font:800 2rem/1.1 var(--head)}
.ank-pick button span{grid-column:1;grid-row:2;font-size:.86rem;font-weight:800;line-height:1.4}
.ank-pick button i{grid-column:1/-1;grid-row:3;font-style:normal;font-size:.68rem;font-weight:700;display:flex;align-items:center;gap:4px}
.ank-pick button i::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--mood)}
.ank-pick button[aria-pressed=true]{border-color:#b90526;box-shadow:inset 0 0 0 2px #b90526}
.ank-pick u{grid-column:2;grid-row:1/span 2;display:block;position:relative;width:48px;height:48px;text-decoration:none;border-radius:50%;box-shadow:0 7px 9px -3px rgba(40,10,20,.5);animation:ank-float 5s ease-in-out infinite}
.ank-pick u svg{display:block;width:100%;height:100%;border-radius:50%}
.ank-pick u::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 26%,rgba(255,255,255,.55),rgba(255,255,255,0) 30%),radial-gradient(circle at 34% 30%,transparent 48%,rgba(10,0,20,.55) 76%)}
.ank-pick .p1 u{box-shadow:0 0 12px 4px rgba(255,150,0,.6)}
.ank-pick .p1 u::after{background:none}
.ank-pick .p4 u,.ank-pick .p7 u,.ank-pick .p8 u{width:54px;height:54px;box-shadow:none}
.ank-pick .p4 u{filter:drop-shadow(0 6px 4px rgba(40,10,20,.4))}
.ank-pick .p4 u::after,.ank-pick .p7 u::after,.ank-pick .p8 u::after{display:none}
.ank-pick .p4 u svg{border-radius:0;-webkit-mask:radial-gradient(closest-side,#000 82%,transparent);mask:radial-gradient(closest-side,#000 82%,transparent)}
.ank-pick u img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 3px rgba(60,25,5,.35))}
/* सूर्य: fire, with turning flames around it */
.ank-pick.picked .p1[aria-pressed=true] u{animation:ank-burn 2.2s ease-in-out infinite}
.ank-pick.picked .p1[aria-pressed=true] u::before{content:"";position:absolute;inset:-11px;border-radius:50%;background:repeating-conic-gradient(rgba(255,150,0,.85) 0 7deg,transparent 7deg 30deg);-webkit-mask:radial-gradient(closest-side,transparent 68%,#000 72%,transparent);mask:radial-gradient(closest-side,transparent 68%,#000 72%,transparent);animation:ank-turn 9s linear infinite}
/* चंद्र: the shadow passes over it, like its phases */
.ank-pick.picked .p2[aria-pressed=true] u::after{background:linear-gradient(90deg,transparent 30%,rgba(8,6,30,.82) 45% 60%,transparent 75%),radial-gradient(circle at 30% 26%,rgba(255,255,255,.55),rgba(255,255,255,0) 30%),radial-gradient(circle at 34% 30%,transparent 48%,rgba(10,0,20,.55) 76%);background-size:300% 100%,100% 100%,100% 100%;animation:ank-phase 6s linear infinite}
/* गुरु: its moons circle it */
.ank-pick.picked .p3[aria-pressed=true] u::before{content:"";position:absolute;inset:-12px;border-radius:50%;background:radial-gradient(circle 3.5px at 50% 4%,#8a5a34 90%,transparent),radial-gradient(circle 2.5px at 8% 70%,#b08a62 90%,transparent),radial-gradient(circle 2px at 92% 66%,#6d4a30 90%,transparent);animation:ank-turn 7s linear infinite}
/* राहु: a swirling purple glow */
.ank-pick.picked .p4[aria-pressed=true] u{animation:ank-aura 2.6s ease-in-out infinite}
.ank-pick.picked .p4[aria-pressed=true] u svg{animation:ank-turn 6s linear infinite reverse}
/* बुध: quick, round and round */
.ank-pick.picked .p5[aria-pressed=true] u{animation:ank-run 1.8s linear infinite}
/* शुक्र: a bright glint sweeps across */
.ank-pick.picked .p6[aria-pressed=true] u::after{background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.85) 50%,transparent 60%),radial-gradient(circle at 30% 26%,rgba(255,255,255,.55),rgba(255,255,255,0) 30%),radial-gradient(circle at 34% 30%,transparent 48%,rgba(10,0,20,.55) 76%);background-size:300% 100%,100% 100%,100% 100%;animation:ank-phase 2.8s ease-in-out infinite}
/* केतु: glides forward along its tail */
.ank-pick.picked .p7[aria-pressed=true] u img{animation:ank-comet 2.8s ease-in-out infinite}
/* शनि: sways, rings and all */
.ank-pick.picked .p8[aria-pressed=true] u img{animation:ank-tilt 5s ease-in-out infinite}
/* मंगल: beats like a red pulse */
.ank-pick.picked .p9[aria-pressed=true] u{animation:ank-beat 1.6s ease-in-out infinite}
.ank-pick.picked .p9[aria-pressed=true] u::before{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #e0401f;animation:ank-ring 1.6s ease-out infinite}
@keyframes ank-turn{to{transform:rotate(360deg)}}
@keyframes ank-burn{50%{box-shadow:0 0 22px 10px rgba(255,150,0,.75)}}
@keyframes ank-phase{from{background-position:100% 0,0 0,0 0}to{background-position:0 0,0 0,0 0}}
@keyframes ank-aura{0%,100%{filter:drop-shadow(0 0 2px #8c46dc)}50%{filter:drop-shadow(0 0 12px #a86ae8) brightness(1.25)}}
@keyframes ank-run{0%,100%{translate:0 -6px}25%{translate:6px 0}50%{translate:0 6px}75%{translate:-6px 0}}
@keyframes ank-comet{0%,100%{transform:translate(4px,-3px)}50%{transform:translate(-5px,4px) scale(1.07)}}
@keyframes ank-tilt{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.08)}}
@keyframes ank-beat{0%,40%,100%{scale:1}20%{scale:1.12}}
@keyframes ank-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.5);opacity:0}}
@keyframes ank-float{50%{translate:0 -3px}}
@media (prefers-reduced-motion:reduce){.ank-pick u,.ank-pick u img,.ank-pick u svg,.ank-pick u::before,.ank-pick u::after{animation:none!important}}
.ank-pick.picked{grid-template-columns:2fr 1fr 1fr}
.ank-pick.picked button{column-gap:2px;padding:4px 5px}
.ank-pick.picked button b{font-size:1.4rem}
.ank-pick.picked button span{grid-column:1/-1;font-size:.76rem}
.ank-pick.picked button i{font-size:.62rem}
.ank-pick.picked u{grid-row:1;transform:scale(.6);transform-origin:100% 50%;margin-left:-14px}
.ank-pick.picked button[aria-pressed=true]{grid-column:1;grid-row:1/span 4;grid-template-columns:1fr;justify-items:center;row-gap:4px;text-align:center}
.ank-pick.picked button[aria-pressed=true]::before{content:"आपका मूलांक";font:800 1.15rem/1.4 var(--head)}
.ank-pick.picked button[aria-pressed=true] b{grid-row:auto;font-size:3.8rem}
.ank-pick.picked button[aria-pressed=true] span{grid-row:auto;font-size:1.35rem}
.ank-pick.picked button[aria-pressed=true] u{grid-column:1;grid-row:auto;transform:scale(1.55);transform-origin:50% 50%;margin:16px 0}
.ank-pick.picked button[aria-pressed=true] i{grid-column:1;grid-row:auto;font-size:1rem}
.ank-card h5{margin:10px 0 6px;font:800 .95rem/1.5 var(--head);border-top:1px solid #eadfe2;padding-top:8px}
.ank-card ul{display:grid;grid-template-columns:1fr 1fr;gap:10px;list-style:none;margin:0 0 8px;padding:0;text-align:center}
.ank-card li a{display:block;color:inherit;text-decoration:none;line-height:1.4}
.ank-card li img{display:block;width:92px;height:92px;margin:0 auto 4px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:3px solid var(--mood);background:#eee}
.ank-card li b{display:block;font-size:.95rem}
.ank-card li span{display:block;font-size:.78rem;color:#6d5a60}
.ank-card li cite{display:block;font-style:normal;font-size:.56rem;line-height:1.3;color:#8a7a80;overflow-wrap:anywhere}
.ank-hint{margin:10px 0 0;text-align:center;font-size:.84rem;color:#f2d9dd}
.ank-card{margin-top:12px;border-radius:14px;background:#fff;color:#22151a;border-top:5px solid var(--mood);padding:10px 14px}
.ank-card div{display:flex;justify-content:space-between;align-items:center;gap:8px;font:800 1.05rem/1.5 var(--head)}
.ank-card em{font-style:normal;color:#fff;background:var(--mood);border-radius:999px;padding:0 14px;font-size:.85rem;line-height:1.9}
.ank-card h4{margin:6px 0 0;font:800 1.35rem/1.5 var(--head);color:var(--mood)}
.ank-card p{margin:6px 0;font-size:1.05rem;line-height:1.6}
.ank-card small{color:#6d5a60}
@media (prefers-reduced-motion:reduce){.ank-pick button{transition:none}}`;
    document.head.append(css);

    const ank = document.createElement("section");
    ank.className = "ank";
    ank.setAttribute("aria-label", "अंक ज्योतिष");
    const date = new Intl.DateTimeFormat("hi-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(Date.now());
    ank.innerHTML = `<div class="ank-head"><div><b>आज का अंक ज्योतिष</b><small>${date} · अपना मूलांक चुनें</small></div><div class="ank-day">${day}<i>दिन अंक</i></div></div>
<div class="ank-pick">${[4, 9, 2, 3, 5, 7, 8, 1, 6].map((n) => `<button type="button" class="p${n}" aria-pressed="false" data-n="${n}" style="--mood:${MOOD[mood(n)][1]}"><b>${n}</b><span>${PLANET[n]}</span><u aria-hidden="true">${CUT[n] ? `<img src="assets/${CUT[n]}.png" alt="">` : `<svg viewBox="${SKY[n][0] - SKY[n][2]} ${SKY[n][1] - SKY[n][2]} ${2 * SKY[n][2]} ${2 * SKY[n][2]}"><image href="assets/planets.png" width="487" height="365"/></svg>`}</u><i>${MOOD[mood(n)][0]}</i></button>`).join("")}</div>
<p class="ank-hint">मूलांक = जन्म तारीख़ के अंकों का जोड़ (जैसे 28 → 2+8=10 → 1)</p>
<div class="ank-card" aria-live="polite" hidden></div>`;
    box.append(ank);
    opener("ank", "अंक ज्योतिष", 3, ank).textContent = `दिन अंक ${day}`;

    const card = ank.querySelector(".ank-card");
    const show = (n) => {
      const m = mood(n), born = [n, n + 9, n + 18, n + 27].filter((x) => x <= 31);
      card.style.setProperty("--mood", MOOD[m][1]);
      card.innerHTML = `<div><span>मूलांक ${n} · ${PLANET[n]}</span><em>${MOOD[m][0]}</em></div><h4>${DAY_WORD[m]}</h4><p>${LINES[n][m]}</p><h5>इसी मूलांक वाले जाने-माने लोग</h5><ul>${PEOPLE[n].map(([who, on, img, page, by]) => `<li><a href="${page}" target="_blank" rel="noopener"><img src="${img}" alt="${who}" loading="lazy" referrerpolicy="no-referrer"><b>${who}</b><span>${on}</span></a><cite>फ़ोटो: ${by}</cite></li>`).join("")}</ul><small>आज अंक ${day} का दिन है (${PLANET[day]}): ${THEME[day]}।<br>जन्म तारीख़ ${born.join(", ")}</small>`;
      ank.querySelector(".ank-pick").classList.add("picked");
      card.hidden = false;
      ank.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === n)));
    };
    ank.querySelector(".ank-pick").addEventListener("click", (e) => {
      const n = +e.target.closest("button")?.dataset.n;
      if (!n) return;
      show(n);
      try { localStorage.setItem("mulank", n); } catch {}
    });
    let mine = 0;
    try { mine = +localStorage.getItem("mulank"); } catch {}
    if (mine >= 1 && mine <= 9) show(mine);
  })();

  fetch("data/social.json").then((r) => r.json()).then(({ newsWhatsApp }) => {
    if (!/^\d{11,15}$/.test(newsWhatsApp || "")) return;
    const send = document.createElement("a");
    send.href = `https://wa.me/${newsWhatsApp}?text=${encodeURIComponent("नमस्ते, मैं आपको एक खबर भेजना चाहता/चाहती हूँ:\n")}`;
    send.target = "_blank";
    send.rel = "noopener";
    const note = tile(send, "send", "खबर भेजें", 2);
    // a website cannot add a contact by itself: this opens a contact card the reader saves
    tiles.insertAdjacentHTML("beforeend", `<a class="save" href="Bharat-Beyond-Conventions-News-Office.vcf">👤 नंबर सेव करें</a>`);
    // the line under the button changes every few seconds
    const lines = ["WhatsApp पर भेजें", "कोई समस्या है?", "कोई घटना देखी?", "आपकी आवाज़, हमारी खबर"];
    let turn = 0;
    const say = () => {
      const line = document.createElement("span");
      line.className = "line";
      line.textContent = lines[turn++ % lines.length];
      note.replaceChildren(line);
    };
    say();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(say, 5000);
  }).catch(() => {});
})();
