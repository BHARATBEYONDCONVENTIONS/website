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
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;order:0;width:100%;max-width:660px;margin:0 auto}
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
@keyframes tile-spin{to{transform:rotate(360deg)}}
@keyframes tile-drift{50%{transform:translateX(9px)}}
@keyframes tile-rain{0%{opacity:0;transform:translateY(-6px)}40%{opacity:1}100%{opacity:0;transform:translateY(8px)}}
@keyframes tile-flash{50%{opacity:.3}}
@keyframes tile-line{from{opacity:0}}
@keyframes tile-ring{0%,80%,100%{transform:rotate(0)}86%{transform:rotate(-8deg)}93%{transform:rotate(6deg)}}
@media (prefers-reduced-motion:reduce){.tile,.tile small,.tile .line,.tile .ring,.tile .rays,.tile .near,.tile .far,.tile .drop{animation:none;transition:none}}`;
  document.head.append(style);

  const box = document.createElement("div");
  box.className = "wrap widgets";
  document.getElementById("ticker").after(box);
  const tiles = document.createElement("div");
  tiles.className = "tiles";
  box.append(tiles);

  // drawn covers, so there is no picture to download
  const COVERS = {
    wx: `<rect width="120" height="90" fill="#2f7fc1"/><g class="rays" fill="#ffd24a"><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(0 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(45 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(90 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(135 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(180 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(225 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(270 76 34)"/><rect x="74.5" y="3" width="3" height="8" rx="1.5" transform="rotate(315 76 34)"/></g><circle cx="76" cy="34" r="19" fill="#ffd24a"/><g class="far" fill="#cfe4f5"><path transform="translate(62 2) scale(.5)" d="M28 70a15 15 0 0 1 4-29 20 20 0 0 1 38-2 16 16 0 0 1 2 31z"/></g><g stroke="#bfe3ff" stroke-width="3" stroke-linecap="round"><path class="drop" style="animation-delay:0.00s" d="M36 72l-3 8"/><path class="drop" style="animation-delay:0.35s" d="M50 72l-3 8"/><path class="drop" style="animation-delay:0.70s" d="M64 72l-3 8"/></g><path class="near" d="M28 70a15 15 0 0 1 4-29 20 20 0 0 1 38-2 16 16 0 0 1 2 31z" fill="#fff"/>`,
    send: `<rect width="120" height="90" fill="#128c4a"/><g class="ring"><g transform="translate(30 15) scale(2.5)"><path fill="#25d366" stroke="#fff" stroke-width="1.6" d="M3.5 20.5l1.3-4.4a8.5 8.5 0 1 1 3.2 3.2z"/><path fill="#fff" d="M9 7.5c.4 0 .7 0 .9.5l.8 1.9-.8 1.1c.8 1.6 1.9 2.7 3.6 3.5l.9-1.1 2 .9c0 1.2-.9 2.1-2.1 2.1-3.3-.2-7.1-4-7.1-6.9 0-.9.8-2 1.8-2z"/></g></g>`,
    ank: `<rect width="120" height="90" fill="#4a0a1c"/><g font-family="sans-serif" font-weight="800" font-size="16" text-anchor="middle"><rect x="25" y="9" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="36" y="26" fill="#ffd878">4</text><rect x="49" y="9" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="60" y="26" fill="#ffd878">9</text><rect x="73" y="9" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="84" y="26" fill="#ffd878">2</text><rect x="25" y="34" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="36" y="51" fill="#ffd878">3</text><rect x="49" y="34" width="22" height="23" rx="5" fill="#e0b252" stroke="#e0b252" stroke-width="1"/><text x="60" y="51" fill="#3b0816">5</text><rect x="73" y="34" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="84" y="51" fill="#ffd878">7</text><rect x="25" y="59" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="36" y="76" fill="#ffd878">8</text><rect x="49" y="59" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="60" y="76" fill="#ffd878">1</text><rect x="73" y="59" width="22" height="23" rx="5" fill="#6b1228" stroke="#e0b252" stroke-width="1"/><text x="84" y="76" fill="#ffd878">6</text></g><g fill="#ffd878"><path d="M11 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M108 58l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/><circle cx="106" cy="20" r="2"/><circle cx="14" cy="70" r="2"/></g>`,
  };
  const tile = (el, kind, title, order) => {
    el.className = "tile";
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
      const name = far(town) < 1 ? `${town[0]} के पास` : "आपकी जगह";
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
      wxNote.textContent = `आपके यहाँ ${Math.round(w.temp)}°`;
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
.ank-pick{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.ank-pick button{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:8px;text-align:left;padding:7px 9px;border-radius:12px;border:1px solid rgba(255,216,120,.28);background:rgba(255,255,255,.07);color:#fff;cursor:pointer;font:inherit;transition:transform .2s,background .2s}
.ank-pick button b{grid-row:span 2;font:800 1.7rem/1 var(--head);color:#ffd878}
.ank-pick button span{font-size:.82rem;font-weight:700;line-height:1.3}
.ank-pick button i{font-style:normal;font-size:.7rem;line-height:1.3;display:flex;align-items:center;gap:4px;color:#f2d9dd}
.ank-pick button i::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--mood)}
.ank-pick button[aria-pressed=true]{background:#fff;color:#2a0711;border-color:#ffd878;transform:scale(1.04)}
.ank-pick button[aria-pressed=true] b{color:#b90526}.ank-pick button[aria-pressed=true] i{color:#5b3a41}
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
    const dots = ["#3ccf7a", "#f3c84b", "#ff5a6e"];
    const date = new Intl.DateTimeFormat("hi-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(Date.now());
    ank.innerHTML = `<div class="ank-head"><div><b>आज का अंक ज्योतिष</b><small>${date} · अपना मूलांक चुनें</small></div><div class="ank-day">${day}<i>दिन अंक</i></div></div>
<div class="ank-pick">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" aria-pressed="false" data-n="${n}" style="--mood:${dots[mood(n)]}"><b>${n}</b><span>${PLANET[n]}</span><i>${MOOD[mood(n)][0]}</i></button>`).join("")}</div>
<p class="ank-hint">मूलांक = जन्म तारीख़ के अंकों का जोड़ (जैसे 28 → 2+8=10 → 1)</p>
<div class="ank-card" aria-live="polite" hidden></div>`;
    box.append(ank);
    opener("ank", "अंक ज्योतिष", 3, ank).textContent = `दिन अंक ${day}`;

    const card = ank.querySelector(".ank-card");
    const show = (n) => {
      const m = mood(n), born = [n, n + 9, n + 18, n + 27].filter((x) => x <= 31);
      card.style.setProperty("--mood", MOOD[m][1]);
      card.innerHTML = `<div><span>मूलांक ${n} · ${PLANET[n]}</span><em>${MOOD[m][0]}</em></div><h4>${DAY_WORD[m]}</h4><p>${LINES[n][m]}</p><small>आज अंक ${day} का दिन है (${PLANET[day]}): ${THEME[day]}।<br>जन्म तारीख़ ${born.join(", ")}</small>`;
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
