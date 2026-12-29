import type { Site } from "./site.js";

const base = () => (process.env.PILATES_API_BASE || "https://api.pilatesrehberi.com").replace(/\/+$/, "");
const serverKey = () => process.env.ASSISTANT_MCP_SERVER_KEY ?? "";
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(readonly status: number, readonly errorKey: string, readonly details?: unknown) { super(errorKey); }
}

type Query = Record<string, string | number | boolean | undefined>;
async function send<T>(method: string, path: string, headers: Record<string, string>, o: { query?: Query; body?: unknown } = {}): Promise<T> {
  const url = new URL(`${base()}${path}`);
  for (const [k, v] of Object.entries(o.query ?? {})) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  let r: Response;
  try {
    r = await fetch(url, {
      method,
      headers: { Accept: "application/json", "User-Agent": "pilates-mcp/1.0", ...(o.body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(503, "unavailable");
  }
  const text = await r.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* JSON değil */ }
  if (!r.ok) throw new ApiError(r.status, body?.errorKey ?? "internal.error", body?.details);
  return body as T;
}

/** Herkese açık veri. Proje anahtarı varsa son kullanıcının IP'si de gider (hız sınırı kişi başına işler). */
export function publicApi(site: Site, ip: string) {
  const root = `/api/public/v1/projects/${site.key}`;
  const key = process.env[site.apiKeyEnv];
  const h: Record<string, string> = { "X-Language": site.locale, ...(key ? { "X-Api-Key": key, "X-End-User-Ip": ip } : {}) };
  return {
    get: <T = any>(path: string, query?: Query) => send<T>("GET", `${root}${path}`, h, { query }),
    draft: (body: unknown) => {
      if (!serverKey()) throw new ApiError(503, "unavailable");
      return send<{ url: string; expiresAt: string }>("POST", `${root}/assistant-drafts`, { ...h, "X-Mcp-Server-Key": serverKey(), "X-Mcp-Client-Ip": ip }, { body });
    },
  };
}
export type PublicApi = ReturnType<typeof publicApi>;

export const STUDIO_KEY_RE = /^pilasst_[0-9a-f]{64}$/;
export interface StudioSession { accessToken: string; workspaceId: string; projectKey: string; studioName: string; expiresAt?: string }

/** Anahtar → 15 dk'lık kısıtlı oturum. İptal API'de her istekte yeniden denetlenir; burada saklama yoktur. */
export async function studioSession(site: Site, token: string): Promise<StudioSession> {
  if (!serverKey()) throw new ApiError(503, "unavailable");
  const s = await send<StudioSession>("POST", "/api/auth/assistant/exchange", { "X-Mcp-Server-Key": serverKey() }, { body: { token } });
  // Türkiye anahtarı UK adresinde (ve tersi) çalışmaz.
  if (s.projectKey !== site.key) throw new ApiError(401, "wrong_site");
  return s;
}
export function studioApi(site: Site, s: StudioSession) {
  return <T = any>(method: string, path: string, o?: { query?: Query; body?: unknown }) =>
    send<T>(method, `/api/workspaces/${s.workspaceId}/${path}`, { Authorization: `Bearer ${s.accessToken}`, "X-Language": site.locale }, o);
}
export type StudioApi = ReturnType<typeof studioApi>;

const MESSAGES: Record<string, string> = {
  "assistant.health_info": "The draft contains health information (injury, illness, pregnancy, pain…). Remove it: health details must never go through the assistant. The user can tell the studio directly.",
  "assistant.studio_not_found": "No studio with that slug on this site. Use search_studios to get the exact slug.",
  "common.rate_limited": "Too many requests. Wait a while before trying again; do not retry in a loop.",
  "mcp.route_not_allowed": "This action is closed to the assistant connection. The studio does it in its own panel.",
  "listing.not_found": "No studio with that slug on this site.",
  "geo.area_not_found": "Unknown area. Use list_areas for valid slugs.",
  "listing.invalid_category": "Unknown pilates type. Use a slug from list_pilates_types.",
  unavailable: "The service cannot be reached right now. Try again in a minute.",
};
export function explain(e: unknown): string {
  if (!(e instanceof ApiError)) { console.error("tool failed", e); return "Unexpected error."; }
  if (MESSAGES[e.errorKey]) return MESSAGES[e.errorKey];
  if (e.status === 401) return "The connection key is invalid, expired or revoked. The studio can create a new one in its panel.";
  if (e.status === 404) return "Not found.";
  if (e.status >= 500) return "The service had a problem. Try again in a minute.";
  return `Rejected (${e.errorKey})${e.details ? `: ${JSON.stringify(e.details)}` : ""}`;
}
