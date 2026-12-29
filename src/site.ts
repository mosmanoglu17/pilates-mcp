/** Alan adı siteyi belirler: iki ülkenin verisi hiçbir araçta karışmaz, araçlar site parametresi almaz. */
export type ProjectKey = "pr-tr" | "ps-gb";
export interface Site {
  key: ProjectKey; name: string; web: string; mcp: string; panel: string;
  language: string; locale: "tr" | "en"; currency: string; country: string;
  apiKeyEnv: string;
}
export const SITES: Record<ProjectKey, Site> = {
  "pr-tr": {
    key: "pr-tr", name: "Pilates Rehberi", web: "https://www.pilatesrehberi.com", mcp: "https://mcp.pilatesrehberi.com", panel: "https://app.pilatesrehberi.com",
    language: "Turkish", locale: "tr", currency: "TRY", country: "Türkiye", apiKeyEnv: "PILATES_API_KEY_TR",
  },
  "ps-gb": {
    key: "ps-gb", name: "Pilates Studios UK", web: "https://pilatesstudios.uk", mcp: "https://mcp.pilatesstudios.uk", panel: "https://app.pilatesstudios.uk",
    language: "British English", locale: "en", currency: "GBP", country: "the United Kingdom", apiKeyEnv: "PILATES_API_KEY_UK",
  },
};
export function siteOfHost(host: string | undefined): Site | null {
  const h = (host ?? "").toLowerCase().split(",")[0].trim().split(":")[0];
  if (h === "mcp.pilatesrehberi.com") return SITES["pr-tr"];
  if (h === "mcp.pilatesstudios.uk") return SITES["ps-gb"];
  const fallback = process.env.DEFAULT_PROJECT;
  return fallback === "pr-tr" || fallback === "ps-gb" ? SITES[fallback] : null;
}
