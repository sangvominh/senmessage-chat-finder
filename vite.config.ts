import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Trình duyệt chặn mọi kết nối ra ngoài, nên tin nhắn không thể bị gửi đi. */
const CONTENT_POLICY = [
  "default-src 'self'",
  "connect-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

const lockdown = (): Plugin => ({
  name: "lockdown",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: { "http-equiv": "Content-Security-Policy", content: CONTENT_POLICY },
      injectTo: "head-prepend",
    },
  ],
});

/** Tạo sw.js với danh sách file của bản build, để app mở được cả khi mất mạng. */
const offline = (): Plugin => ({
  name: "offline",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const files = ["./", ...Object.keys(bundle), ...readdirSync("public")].filter(
      (f) => f !== "index.html" && !f.endsWith(".woff"),
    );
    const version = createHash("sha256");
    for (const [name, item] of Object.entries(bundle)) {
      version.update(name).update(item.type === "chunk" ? item.code : item.source);
    }
    for (const name of readdirSync("public")) version.update(readFileSync(`public/${name}`));
    this.emitFile({
      type: "asset",
      fileName: "sw.js",
      source: serviceWorker(`senmessage-${version.digest("hex").slice(0, 12)}`, files),
    });
  },
});

const serviceWorker = (cache: string, files: string[]) => `const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(files)};
self.addEventListener("install", (e) => {
  // Hỏi lại máy chủ, để không cất nhầm trang cũ còn trong bộ nhớ đệm.
  const fresh = FILES.map((f) => new Request(f, { cache: "no-cache" }));
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(fresh)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("senmessage-") && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (request.mode === "navigate") {
    e.respondWith(fetch(request).catch(() => caches.match("./", { ignoreVary: true })));
  } else {
    // Máy chủ có thể trả "Vary: Origin", mà tên file đã có mã riêng nên không cần so.
    e.respondWith(
      caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)),
    );
  }
});
`;

// https://vite.dev/config/
export default defineConfig({
  // Đường dẫn tương đối để chạy được ở bất kỳ thư mục nào, kể cả GitHub Pages.
  base: "./",
  plugins: [react(), lockdown(), offline()],
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
