// Some computers only bring the installed app forward when an alert is tapped, without its link.
// So the link is also left where the app looks for it, and told to a window that is already open.
self.addEventListener("notificationclick", (e) => {
  const url = e.notification.data && e.notification.data.launchURL;
  if (!url) return;
  e.waitUntil((async () => {
    const box = await caches.open("bbc-alert");
    await box.put("/alert-link", new Response(JSON.stringify({ url, at: Date.now() })));
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    open.forEach((w) => w.postMessage({ alertLink: url }));  // only the one on screen takes it
  })());
});
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
