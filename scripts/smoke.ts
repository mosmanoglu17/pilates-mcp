/** Çalışan sunucuya karşı salt okunur duman testi: npx tsx scripts/smoke.ts [adres] [host]. Taslak açmaz, mesaj göndermez. */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const [url = "https://mcp.pilatesrehberi.com/mcp", host] = process.argv.slice(2);
const c = new Client({ name: "smoke", version: "1" });
await c.connect(new StreamableHTTPClientTransport(new URL(url), host ? { requestInit: { headers: { "x-forwarded-host": host } } } : undefined));
const call = async (name: string, args = {}) => {
  const r: any = await c.callTool({ name, arguments: args });
  console.log(`\n## ${name} ${JSON.stringify(args)}${r.isError ? " HATA" : ""}\n${r.content[0].text.slice(0, 700)}`);
  if (r.isError) process.exitCode = 1;
  try { return JSON.parse(r.content[0].text); } catch { return null; }
};
console.log((await c.listTools()).tools.map((t) => t.name).join(", "));
const uk = (host ?? url).includes("pilatesstudios");
await call("list_pilates_types");
const s = await call("search_studios", uk ? { city: "london", type: "reformer-pilates", limit: 2 } : { city: "istanbul", district: "besiktas", type: "aletli-reformer-pilates", limit: 2 });
if (uk) await call("search_studios", { postcode: "SE16 4AA", limit: 1 });
await call("get_studio", { slug: s.studios[0].slug });
await call("list_areas", { city: uk ? "london" : "istanbul", search: uk ? "acton" : "besik" });
await call("get_price_ranges", { city: uk ? "london" : "istanbul" });
await c.close();
