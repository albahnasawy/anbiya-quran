const CACHE_NAME = "anbiya-quran-v31";
const PRECACHE_URLS = [
  "/",
  "/ar",
  "/manifest.webmanifest",
  "/data/search-index.json",
  "/favicon.ico",
  "/favicon.svg",
  "/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/brand/wordmark-gold.svg",
  "/brand/wordmark-emerald.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept Next.js RSC flight data requests or video files with stale cache
  if (
    request.headers.get("RSC") === "1" ||
    url.searchParams.has("_rsc") ||
    url.pathname.endsWith(".mp4")
  ) {
    return;
  }

  // Static assets, QCF V2 fonts & derived data: Cache-first with background refresh
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/data/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/favicon.ico" ||
    url.pathname === "/favicon.svg" ||
    url.pathname === "/apple-touch-icon.png" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, clone));
            }
            return res;
          })
          .catch(() => cached || Response.error());
        return cached || network;
      })
    );
    return;
  }

  // Page navigations: Network-first, falling back ONLY to exact cached page (never silently redirecting to "/")
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(async () => {
          const exact = await caches.match(request, { ignoreSearch: true });
          if (exact) return exact;
          return new Response(
            `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>غير متصل — الأنبياء في القرآن</title><style>body{font-family:system-ui,sans-serif;background:#f6f2eb;color:#1f2421;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}.card{max-width:420px;background:#fff;border:1px solid #dfd6c7;border-radius:20px;padding:28px}a,button{display:inline-block;margin-top:14px;padding:10px 18px;border-radius:12px;background:#0f5132;color:#fff;text-decoration:none;border:0;cursor:pointer;font-size:14px}</style></head><body><div class="card"><h2>هذه الصفحة غير محفوظة أوفلاين بعد</h2><p>تأكد من الاتصال بالإنترنت ثم أعد المحاولة، أو استخدم زر «تحميل كامل الموسوعة أوفلاين» من صفحة مكتبتي لحفظ جميع الصفحات على جهازك.</p><button onclick="location.reload()">إعادة المحاولة</button></div></body></html>`,
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        })
    );
  }
});
