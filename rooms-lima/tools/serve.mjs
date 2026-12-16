/*
  Local preview server for VOSS Rooms (no dependencies, Node 18+).

    node rooms-lima/tools/serve.mjs          → http://localhost:8080/rooms-lima/
    node rooms-lima/tools/serve.mjs 3000     → custom port

  Serves the whole repository root so the page resolves the same absolute
  paths it uses in production (/rooms-lima/…, /assets/favicon/…, /favicon.ico).
  Development only: it is never deployed.
*/
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const PORT = Number(process.argv[2]) || 8080;
const TYPES = {
  ".woff2": "font/woff2",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (path !== ROOT && !path.startsWith(ROOT + sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    let info = await stat(path).catch(() => null);
    if (info && info.isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        res.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
        return;
      }
      path = join(path, "index.html");
      info = await stat(path).catch(() => null);
    }
    if (!info && !extname(path)) {
      // Mirrors the .htaccess rule that serves "page" from "page.html".
      path = `${path}.html`;
      info = await stat(path).catch(() => null);
    }
    if (!info) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    const body = await readFile(path);
    res.writeHead(200, {
      "Content-Type": TYPES[extname(path).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (err) {
    res.writeHead(500).end(String(err));
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`VOSS Rooms → http://localhost:${PORT}/rooms-lima/`);
});
