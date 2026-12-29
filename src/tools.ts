import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { explain } from "./api.js";

export const READ = { readOnlyHint: true, openWorldHint: false };
/** Taslak yalnız link üretir: stüdyoya ya da rehbere bir şey gitmez. */
export const DRAFT = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
export const WRITE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

export function registrar(server: McpServer) {
  return <S extends z.ZodRawShape>(
    name: string,
    spec: { title: string; description: string; input: S; annotations?: Record<string, boolean> },
    fn: (args: z.objectOutputType<S, z.ZodTypeAny>) => Promise<unknown>,
  ) => {
    server.registerTool(
      name,
      { title: spec.title, description: spec.description, inputSchema: spec.input, annotations: { title: spec.title, ...(spec.annotations ?? READ) } },
      (async (args: any) => {
        try {
          return { content: [{ type: "text" as const, text: JSON.stringify((await fn(args)) ?? { ok: true }, null, 1) }] };
        } catch (e) {
          return { content: [{ type: "text" as const, text: explain(e) }], isError: true };
        }
      }) as any,
    );
  };
}

/** Dakika aralıkları → "09:00-18:00"; ISO gün 1 = Pazartesi. */
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export function readHours(h: Record<string, [number, number][]> | null | undefined) {
  if (!h) return null;
  return Object.fromEntries(DAYS.map((d, i) => [d, h[i + 1]?.length ? h[i + 1].map(([a, b]) => `${hhmm(a)}-${hhmm(b)}`).join(", ") : "closed"]));
}
export function writeHours(days: Partial<Record<(typeof DAYS)[number], string[]>>, current: Record<string, [number, number][]>) {
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const out: Record<string, [number, number][]> = {};
  DAYS.forEach((d, i) => {
    out[i + 1] = days[d] ? days[d]!.map((r) => r.split("-").map(min) as [number, number]) : (current[i + 1] ?? []);
  });
  return out;
}
