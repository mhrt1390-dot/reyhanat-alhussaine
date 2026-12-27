// اول شبکه، در حالت آفلاین نسخهٔ ذخیره‌شده
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || e.request.url.includes(".php") || e.request.headers.has("range")) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open("rh34").then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});
