const CACHE_NAME = "haohao-words-v1";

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
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          "<!doctype html><html lang='zh-CN'><meta charset='utf-8'><title>离线提示 - 好好记单词</title><body style='font-family:sans-serif;display:flex;height:100vh;align-items:center;justify-content:center;color:#52525b'><div style='text-align:center'><h2>当前处于离线状态</h2><p>请确认本地服务 127.0.0.1:3000 正在运行后刷新页面。</p></div></body></html>",
          { headers: { "Content-Type": "text/html; charset=utf-8" } }
        )
    )
  );
});
