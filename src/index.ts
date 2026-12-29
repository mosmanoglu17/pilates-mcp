import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import express, { type Request, type Response } from "express";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";
import { ApiError, STUDIO_KEY_RE, explain, studioSession } from "./api.js";
import { INVALID, handoff } from "./handoff.js";
import { createPublicServer } from "./public.js";
import { siteOfHost, type Site } from "./site.js";
import { createStudioServer } from "./studio.js";

const rpc = (res: Response, status: number, code: number, message: string) => void res.status(status).json({ jsonrpc: "2.0", error: { code, message }, id: null });

/** Cloudflare başlığı, yoksa proxy zincirinin ilk adresi. */
function clientIp(req: Request): string {
  const ip = String(req.headers["cf-connecting-ip"] ?? String(req.headers["x-forwarded-for"] ?? "").split(",")[0]).trim();
  return isIP(ip) ? ip : (req.socket.remoteAddress ?? "0.0.0.0").replace(/^::ffff:/, "");
}

/** Oturumsuz: her istekte yeni sunucu ve taşıma; kopya sayısı artınca yapışkan oturum gerekmez. */
async function serve(req: Request, res: Response, server: McpServer) {
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { void transport.close(); void server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (e) {
    console.error("MCP request failed", e);
    if (!res.headersSent) rpc(res, 500, -32603, "Internal server error");
  }
}

/** Anahtar başına dakikada 60 istek (tek kopya bellekte; API kendi sınırlarını ayrıca uygular). */
const hits = new Map<string, { n: number; until: number }>();
function limited(key: string, max = 60): boolean {
  const now = Date.now();
  if (hits.size > 5_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + 60_000 }); return false; }
  return ++h.n > max;
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization, mcp-session-id, mcp-protocol-version");
    res.setHeader("Access-Control-Expose-Headers", "mcp-session-id");
    res.setHeader("Strict-Transport-Security", "max-age=31536000");
    if (req.method === "OPTIONS") return void res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: "256kb" }));
  app.get("/health", (_req, res) => void res.json({ status: "ok" }));
  app.use((req, res, next) => {
    const site = siteOfHost(String(req.headers["x-forwarded-host"] ?? req.headers.host ?? ""));
    if (!site) return rpc(res, 421, -32000, "Unknown host");
    res.locals.site = site;
    next();
  });
  const site = (res: Response) => res.locals.site as Site;
  app.get("/", (_req, res) => res.redirect(302, `${site(res).web}/mcp`));
  app.post("/mcp", (req, res) => serve(req, res, createPublicServer(site(res), clientIp(req))));

  const tokenOf = (req: Request) => {
    const auth = req.headers.authorization ?? "";
    return [auth.startsWith("Bearer ") ? auth.slice(7).trim() : "", String(req.params.token ?? "")].find((t) => STUDIO_KEY_RE.test(t));
  };
  const account = async (req: Request, res: Response) => {
    const token = tokenOf(req);
    if (!token) return rpc(res, 401, -32001, "Unauthorized: a valid studio connection key is required");
    if (limited(token)) return rpc(res, 429, -32002, "Too many requests. Wait a minute.");
    let s;
    try { s = await studioSession(site(res), token); } catch (e) { return rpc(res, e instanceof ApiError && e.status < 500 ? 401 : 503, -32001, explain(e)); }
    await serve(req, res, createStudioServer(site(res), s));
  };
  app.post("/account", account);
  app.post("/account/:token", account);
  app.get("/account/:token", async (req, res) => {
    if (String(req.headers.accept ?? "").includes("text/event-stream")) return rpc(res, 405, -32000, "Method not allowed. Use POST.");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.type("text/markdown; charset=utf-8");
    const token = tokenOf(req);
    if (!token) return void res.status(404).send(INVALID);
    if (limited(token)) return void res.status(429).send("Too many requests.\n");
    try { res.send(handoff(site(res), await studioSession(site(res), token))); }
    catch (e) { if (e instanceof ApiError && e.status < 500) res.status(404).send(INVALID); else res.status(503).send("# Temporarily unavailable\n\nTry again in a minute.\n"); }
  });
  app.all(["/mcp", "/account", "/account/:token"], (_req, res) => rpc(res, 405, -32000, "Method not allowed. This server is stateless; use POST."));
  return app;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.env.PORT ?? 3000);
  createApp().listen(port, "0.0.0.0", () => console.log(`pilates-mcp :${port} (mcp.pilatesrehberi.com, mcp.pilatesstudios.uk)`));
}
