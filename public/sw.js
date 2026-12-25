const CACHE_NAME = "haohao-words-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;
  if (event.request.mode !== "navigate") return;

  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          "<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>网络暂不可用 - 好好记单词</title><body style='margin:0;font-family:-apple-system,BlinkMacSystemFont,PingFang SC,Microsoft YaHei,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#eef3fb;color:#111318;padding:24px'><div style='max-width:380px;text-align:center;background:rgba(255,255,255,0.82);padding:32px;border-radius:28px;box-shadow:0 18px 44px rgba(15,23,42,0.08)'><h2 style='margin:0 0 10px;font-size:20px'>当前网络暂不可用</h2><p style='margin:0 0 20px;font-size:13px;line-height:1.6;color:#52525b'>请检查网络连接后点击下方按钮重新加载「好好记单词」。</p><button onclick='location.reload()' style='border:none;background:#1d1d1f;color:#fff;padding:10px 24px;border-radius:999px;font-size:13px;cursor:pointer'>重新加载</button></div></body></html>",
          { headers: { "Content-Type": "text/html; charset=utf-8" } }
        )
    )
  );
});
