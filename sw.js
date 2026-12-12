/* Dinogram bildiriş faylı. Yalnız bu adla (sw.js) saxla. */
const ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEgAAABICAMAAABiM0N1AAAASFBMVEVdpSD9/vwzjTGVxgyEvBIAAACw05XJ4ameymZxsEtgpBhjqR9iqB94eAWHvGYRfxwA/wAjgzejzgUhgjiizQZ7+Aaj0QX//wDJRNrcAAAAGHRSTlP+//7+/wD/////D12kAv8DAaVcX6QCEQGUrepRAAACk0lEQVR42q3YiY6jMAwAUDeQg5t2Svn/P12Ho4RgpwbWmpGQCk+2SQIE9BYD/n9e73d2jHwNmKKuqxJPboKLIWRQyciInBnzVnOEBg2vTM5MgdQQQeOoOSYBIaWHPoQww0uOl5byJmjUn/clxrdq0P0K9SPv/ISgLr/QoG84KE3Fgf973WCmPpVeGa/2OZRGhPrPXQfAZ1Tq113Gp9SA/mT3IUwHfiYEkqg0wDvBgDTqBj58PpBnztkHhrXGuXRt9JTPEYJsRrawCasiK/NOFilzGLY2GmIYH46DSMc9+LBMTpRjHskQQnluHz+iEEB5uq5ETlccUjrcL4lDDYM4ISuCiDZF00KWEDUIIsgJoWNK0YSXOscu7deNTAw9khA4OVTQ0LKQbffM4onzVGkB2rWaYjuh3TEK9svqdh7+BDBNdzxQU6b+AOgmqQTkw6wHxffKJJQzkDJrLyZIcZBSExQ+dsy+l98LzGoXQii4a6ZdVNu2S6KuDVaqNmQ8tHsOXrj9aoGi5+DpAakYyJ6dIjG0FiyftCpkVigYEcKU5rGQgtyJDikVQbtZY8SFqQiK1wNBce3BoaDfklFAQMSTxZ7ORyn68WvO3PiLkAEqHw7iGTqdk5B1BXAODblgKVkab1yxX39EkFnrIH9VZOA7G1OZLZhXM9J5ctA5xkMV1SLbwjlH/eGb9hHi36c5B3td1nAiOOfZga7uM1gZfh2V/wMCDY04JZVMCD9Fy9uO6uaP4+qu84d7CPi5XoqkdGHzBkKj6zv5PHW37o30PwdTyum2TZZepyWVdvrdtk91tc+62+1oDXxSqXRA9/HWWKm76vTE6Lbrt806LK+sajnzRGYpaw/Ne1xo1YL18PnnL+yCi/8Bqqgok60QwG0AAAAASUVORK5CYII=";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    if (!d.force && list.some(c => c.visibilityState === "visible")) return;
    await self.registration.showNotification(d.title || "Dinogram", {
      body: d.body || "",
      icon: ICON,
      tag: d.tag || "dinogram",
      renotify: true,
      vibrate: [120, 60, 120],
      data: {hash: d.hash || "chats"}
    });
  })());
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || "chats";
  e.waitUntil((async () => {
    const base = self.registration.scope;
    const list = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    for (const c of list) {
      if (c.url.startsWith(base)) { await c.focus(); c.postMessage({go: hash}); return; }
    }
    await self.clients.openWindow(base + "#" + hash);
  })());
});
