const SHELL_CACHE = "haohao-shell-v4";
const PAGE_CACHE = "haohao-pages-v4";
const TTS_CACHE = "haohao-tts-v1";
const VOCAB_DATA_CACHE = "haohao-vocab-data-v1";
const MAX_TTS_ENTRIES = 1500;
const MAX_PAGE_ENTRIES = 60;
const MAX_DATA_ENTRIES = 80;

const PRECACHE_URLS = [
  "/manifest.json",
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

const PUBLIC_CACHEABLE_PAGE_PREFIXES = [
  "/",
  "/practice",
  "/etymology",
  "/guides",
  "/ielts",
  "/search",
  "/reader",
  "/typing-game",
  "/vocab-test",
  "/vocab-compare",
  "/synonym-match",
  "/collocations",
  "/polysemy",
  "/minimal-pairs",
  "/answer-prediction",
  "/vocabulary/",
];

function isPublicCacheablePage(pathname) {
  if (pathname === "/") return true;
  return PUBLIC_CACHEABLE_PAGE_PREFIXES.some(
    (prefix) => prefix !== "/" && (pathname === prefix || pathname.startsWith(prefix))
  );
}

function isPublicCacheableDataApi(pathname) {
  return (
    /^\/api\/vocabularies\/[^/]+\/words$/.test(pathname) ||
    pathname === "/api/practice/chapters" ||
    pathname === "/api/etymology/root-family"
  );
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const toDelete = keys.slice(0, keys.length - maxEntries);
      await Promise.all(toDelete.map((req) => cache.delete(req)));
    }
  } catch {}
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([SHELL_CACHE, PAGE_CACHE, TTS_CACHE, VOCAB_DATA_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. Cache-First for immutable Neural TTS clips (/api/tts) so Walkman, dictation & offline packs play with 0ms latency
  if (url.pathname === "/api/tts") {
    event.respondWith(
      caches.open(TTS_CACHE).then(async (cache) => {
        const cached = (await cache.match(url.href)) || (await cache.match(req));
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh.ok && (fresh.headers.get("content-type") || "").includes("audio/")) {
            cache.put(url.href, fresh.clone()).then(() => trimCache(TTS_CACHE, MAX_TTS_ENTRIES));
          }
          return fresh;
        } catch {
          return new Response("Offline audio not cached", { status: 503 });
        }
      })
    );
    return;
  }

  // 2. Network-First + Offline Cache Fallback for public read-only vocabulary & chapter data
  if (isPublicCacheableDataApi(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches
              .open(VOCAB_DATA_CACHE)
              .then((cache) =>
                cache.put(url.href, copy).then(() => trimCache(VOCAB_DATA_CACHE, MAX_DATA_ENTRIES))
              )
              .catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(VOCAB_DATA_CACHE);
          const cached = (await cache.match(url.href)) || (await cache.match(req));
          if (cached) return cached;
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: "OFFLINE_NOT_CACHED", message: "当前离线且该章节数据尚未缓存" },
            }),
            { status: 503, headers: { "Content-Type": "application/json; charset=utf-8" } }
          );
        })
    );
    return;
  }

  // Never intercept or cache other dynamic/authenticated API routes
  if (url.pathname.startsWith("/api/")) return;

  // 3. Stale-While-Revalidate for immutable Next.js static bundles, fonts, and PWA icons
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // 4. Network-First with offline cache fallback for HTML navigations
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && isPublicCacheablePage(url.pathname)) {
            const copy = res.clone();
            caches
              .open(PAGE_CACHE)
              .then((cache) => cache.put(req, copy).then(() => trimCache(PAGE_CACHE, MAX_PAGE_ENTRIES)))
              .catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          const homeCached = await caches.match("/");
          if (homeCached) return homeCached;
          return new Response(
            "<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>离线模式 - 好好记单词</title><body style='margin:0;font-family:-apple-system,BlinkMacSystemFont,PingFang SC,Microsoft YaHei,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#eef3fb;color:#111318;padding:24px'><div style='max-width:380px;text-align:center;background:rgba(255,255,255,0.88);padding:32px;border-radius:28px;box-shadow:0 18px 44px rgba(15,23,42,0.08)'><h2 style='margin:0 0 10px;font-size:20px'>当前处于离线状态</h2><p style='margin:0 0 20px;font-size:13px;line-height:1.6;color:#52525b'>此页面尚未离线缓存。恢复网络后点击下方按钮重新加载，已缓存的词包页与语音可随时无网复听。</p><button onclick='location.reload()' style='border:none;background:#1d1d1f;color:#fff;padding:10px 24px;border-radius:999px;font-size:13px;cursor:pointer'>重新加载</button></div></body></html>",
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        })
    );
  }
});
