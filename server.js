const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = 5500;
const HOST = "0.0.0.0";
const ROOT = __dirname;
const DATA_PATH = path.join(ROOT, "data", "topics.json");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function safeFilePath(urlPath) {
  const normalized = path.normalize(urlPath).replace(/^\\+/, "");
  const resolved = path.join(ROOT, normalized);
  if (!resolved.startsWith(ROOT)) {
    return null;
  }
  return resolved;
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10 * 1024 * 1024) {
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function handleApi(req, res, pathname) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,PUT,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return true;
  }

  const normalizedPath = pathname.replace(/\/+$/, "");
  if (normalizedPath !== "/api/topics") {
    sendJson(res, 404, { error: "Not found" });
    return true;
  }

  if (req.method === "GET") {
    try {
      const raw = await fs.promises.readFile(DATA_PATH, "utf8");
      const json = JSON.parse(raw);
      sendJson(res, 200, json);
    } catch (err) {
      sendJson(res, 500, { error: `Unable to read topics file: ${err.message}` });
    }
    return true;
  }

  if (req.method === "PUT") {
    try {
      const body = await readRequestBody(req);
      const parsed = JSON.parse(body);
      if (!parsed || !Array.isArray(parsed.topics)) {
        sendJson(res, 400, { error: "Invalid payload. Expected { topics: [] }." });
        return true;
      }

      await fs.promises.mkdir(path.dirname(DATA_PATH), { recursive: true });
      await fs.promises.writeFile(DATA_PATH, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 500, { error: `Unable to save topics file: ${err.message}` });
    }
    return true;
  }

  sendJson(res, 405, { error: "Method not allowed" });
  return true;
}

async function handleStatic(req, res, pathname) {
  let target = pathname;
  if (target === "/") {
    target = "/index.html";
  }

  const filePath = safeFilePath(target);
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const stat = await fs.promises.stat(filePath);
    if (stat.isDirectory()) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  } catch (_err) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname.startsWith("/api/")) {
      await handleApi(req, res, pathname);
      return;
    }

    await handleStatic(req, res, pathname);
  } catch (err) {
    sendJson(res, 500, { error: `Server error: ${err.message}` });
  }
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running at http://localhost:${PORT}`);
});
