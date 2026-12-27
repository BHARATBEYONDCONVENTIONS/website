"use strict";
// Installing the site as an app, and news alerts through OneSignal.
(() => {
  const installBtn = document.getElementById("install");
  const alertBtn = document.getElementById("alerts");
  const note = document.getElementById("app-note");
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const say = (text) => { note.textContent = text; note.hidden = !text; };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  // A browser may keep an old alert worker for a day, so look for a newer one at every open.
  navigator.serviceWorker?.getRegistration(new URL("push/onesignal/", location.href))
    .then((r) => r?.update()).catch(() => {});

  let prompt = null, installed = false;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; installBtn.hidden = false; localStorage.removeItem("installed"); });
  addEventListener("appinstalled", () => { installed = true; localStorage.setItem("installed", "1"); installBtn.hidden = true; say("ऐप इंस्टॉल हो गया। अब होम स्क्रीन से खोलें।"); setTimeout(() => document.getElementById("ask").close(), 3000); });
  // In a browser tab readers are offered both the app and updates.
  // Where the browser can tell, the button waits for it to say the app is not installed (the event above).
  // Elsewhere (iPhone) it cannot be known, so the button shows unless this browser saw the install.
  if (!standalone && !("onbeforeinstallprompt" in window) && !localStorage.getItem("installed")) installBtn.hidden = false;
  installBtn.onclick = async () => {
    if (!prompt) return say(ios ? "iPhone पर: Safari में शेयर बटन दबाएं, फिर “Add to Home Screen” चुनें।"
      : "ब्राउज़र के मेनू (⋮) में “ऐप इंस्टॉल करें” या “होम स्क्रीन पर जोड़ें” चुनें। पहले से इंस्टॉल हो तो ऐप खोलें।");
    prompt.prompt();
    if ((await prompt.userChoice).outcome === "accepted") installBtn.hidden = true;
    prompt = null;
  };

  // Alerts stay hidden until an app ID is set. OneSignal's code loads only after the reader asks.
  let appId = "", sdk = null;
  const load = () => sdk || (sdk = new Promise((resolve, reject) => {
    const base = new URL(".", location.href).pathname;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        await OneSignal.init({
          appId,
          serviceWorkerPath: base.slice(1) + "push/onesignal/OneSignalSDKWorker.js",
          serviceWorkerParam: { scope: base + "push/onesignal/" },
          allowLocalhostAsSecureOrigin: location.hostname === "localhost",
          promptOptions: { slidedown: { prompts: [{ type: "push", autoPrompt: false }] } },
        });
        resolve(OneSignal);
      } catch (error) { reject(error); }
    });
    const script = Object.assign(document.createElement("script"), { src: "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js", defer: true });
    script.onerror = () => { sdk = null; reject(new Error("blocked")); };
    document.head.append(script);
  }));
  // optIn alone leaves the phone unregistered when the browser already allowed notifications (seen live,
  // 2026-12-25): it is OneSignal's own permission request that creates the subscription.
  const register = async (OneSignal) => {
    if (!OneSignal.User.PushSubscription.token) await OneSignal.Notifications.requestPermission();
    await OneSignal.User.PushSubscription.optIn();
  };
  // The button is only for readers who have not turned alerts on.
  const enabled = () => localStorage.getItem("alerts") === "1" && window.Notification?.permission === "granted";
  alertBtn.onclick = async () => {
    if (ios && !standalone) return say("iPhone पर सूचना के लिए पहले ऐप को Home Screen पर जोड़ें, फिर वहीं से खोलें।");
    if (!("Notification" in window)) return say("इस ब्राउज़र में सूचना उपलब्ध नहीं है।");
    alertBtn.disabled = true;
    // Some browsers ask quietly, with only a small icon in the address bar, so say where to look.
    if (Notification.permission === "default") say("ब्राउज़र के पूछने पर “Allow” चुनें। न दिखे तो ऊपर पते के पास घंटी या ताले का निशान दबाएं।");
    try {
      // Ask while the tap is still fresh; some browsers refuse a prompt that waits for a download.
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission === "granted") {
        // The reader is done once they allow: signing the device up carries on behind, never holding the box open.
        localStorage.setItem("alerts", "1");
        alertBtn.hidden = true;
        say("सूचना चालू हो गई।");
        if (installBtn.hidden) setTimeout(() => popup.close(), 1500);  // else it stays for the install offer
        load().then(register).catch(failed);
      } else if (Notification.permission === "denied") {
        alertBtn.hidden = true;
        say("सूचना रोकी गई है। ब्राउज़र की साइट सेटिंग से अनुमति दें।");
      }
    } catch { failed(); }
    alertBtn.disabled = false;
  };
  const failed = () => {
    localStorage.removeItem("alerts");
    alertBtn.hidden = false;
    if (!document.querySelector("dialog[open]")) popup.showModal();
    say("सूचना सेवा से संपर्क नहीं हो पाया। थोड़ी देर बाद कोशिश करें।");
  };
  // Asked on every visit until the app is installed and alerts are answered; closing it lasts for this visit.
  const popup = document.getElementById("ask");
  const open = () => {
    if (popup.open) return;
    say("");
    document.getElementById("ask-text").textContent = installBtn.hidden ? "नई खबर और एक्सप्लेनर की सूचना पाएं।" : "ऐप इंस्टॉल करें और नई खबर, एक्सप्लेनर की सूचना पाएं।";
    popup.showModal();
  };
  // bharatbeyond.news/install: the link to hand out. It always opens on the Install button.
  const invited = new URLSearchParams(location.search).has("install") && !standalone;
  function ask() {
    if (invited) {
      installBtn.hidden = false;  // without the browser's own offer, the button explains the steps
      return setTimeout(open, 500);
    }
    if (sessionStorage.getItem("asked")) return;
    if (!standalone && localStorage.getItem("installed")) return;  // the app asks for itself
    const answered = !appId || window.Notification?.permission !== "default";  // unsupported, or already answered
    // decided after the wait, when the browser has said whether the app can be installed
    setTimeout(() => {
      if (answered && installBtn.hidden) return;
      if (!document.querySelector("dialog[open]")) open();  // never over a playing video
    }, 1500);
  }
  popup.onclose = () => sessionStorage.setItem("asked", "1");
  popup.onclick = (e) => { if (e.target === popup) popup.close(); };
  document.getElementById("ask-no").onclick = () => popup.close();
  document.getElementById("ask-open").onclick = open;
  fetch("data/social.json", { cache: "no-cache" }).then((r) => r.json()).then((config) => {
    appId = String(config.onesignalAppId || "");
    if (!appId) return ask();
    alertBtn.hidden = enabled();
    if (enabled()) load().then(register).catch(() => {});  // keeps a subscription working, and repairs a missing one
    ask();
  }).catch(() => {});
})();
