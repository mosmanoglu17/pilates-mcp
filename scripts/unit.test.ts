import assert from "node:assert/strict";
import { test } from "node:test";
import { sameStudio } from "../src/public.js";
import { siteOfHost } from "../src/site.js";
import { readHours, writeHours } from "../src/tools.js";

test("alan adı siteyi belirler; bilinmeyen alan adı kapalı", () => {
  assert.equal(siteOfHost("mcp.pilatesrehberi.com")?.key, "pr-tr");
  assert.equal(siteOfHost("MCP.pilatesstudios.uk:443")?.key, "ps-gb");
  assert.equal(siteOfHost("example.com"), null);
});
test("mükerrer stüdyo adı", () => {
  assert.ok(sameStudio("Moda Pilates", "MODA PİLATES STÜDYOSU"));
  assert.ok(sameStudio("Işık Pilates", "isik pilates"));
  assert.ok(!sameStudio("Moda Pilates", "Deniz Pilates"));
  assert.ok(!sameStudio("Reformer Pilates Studio", "Deniz Pilates"));
});
test("saatler: verilmeyen gün korunur, boş liste kapalı", () => {
  const w = writeHours({ mon: ["09:00-13:00", "14:00-18:30"], sun: [] }, { 2: [[600, 660]], 7: [[600, 660]] });
  assert.deepEqual(w[1], [[540, 780], [840, 1110]]);
  assert.deepEqual(w[2], [[600, 660]]);
  assert.deepEqual(w[7], []);
  assert.equal(readHours(w)!.mon, "09:00-13:00, 14:00-18:30");
  assert.equal(readHours(w)!.sun, "closed");
});
