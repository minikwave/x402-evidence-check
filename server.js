import http from "node:http";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkX402Settlement } from "./src/index.js";
import { runDemo } from "./src/demo.js";

const html = readFileSync(new URL("./public/index.html", import.meta.url));
const demoHtml = readFileSync(new URL("./public/demo.html", import.meta.url));
const sha = process.env.RAILWAY_GIT_COMMIT_SHA || "";

export function createServer(reader, {demo = false} = {}) {
  return http.createServer(async (req, res) => {
    const json = (status, data) => {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(data));
    };
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(demo ? demoHtml : html);
    }
    if (req.method === "GET" && req.url === "/health") {
      return json(200, { status: "ok", mode: demo ? "demo" : "lookup",
        network: "eip155:8453", commit: /^[a-f0-9]{40}$/i.test(sha) ? sha : null });
    }
    if (req.method !== "POST" || req.url !== "/check") return json(404, { reason: "not_found" });

    const invalid = { verified: false, reason: "invalid_request" };
    const chunks = [];
    let size = 0;
    let input;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > (demo ? 128 : 16384)) return json(413, invalid);
        chunks.push(chunk);
      }
      input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return json(400, invalid);
    }
    try {
      const result = demo ? await runDemo(input) : await checkX402Settlement(input, reader);
      const code = ["invalid_request", "unsupported_network"].includes(result.reason) ? 400
        : ["lookup_failed", "timeout", "invalid_receipt"].includes(result.reason) ? 503 : 200;
      return json(code, result);
    } catch {
      return json(503, { verified: false, reason: "lookup_failed" });
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  createServer(undefined, {demo: process.argv.includes("--demo")})
    .listen(port, () => console.log(`x402-evidence-check listening on ${port}`));
}
