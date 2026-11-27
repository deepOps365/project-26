import assert from "node:assert/strict";
import { decodeKeepHash, parseShare } from "../src/lib/keepLink";
import { parseNote } from "../src/lib/keep";
import { encodePayload, normTitle, titleVariants } from "../keep-extension/match.js";

let n = 0;
const test = (name: string, fn: () => void) => { fn(); n++; console.log("  ✓", name); };
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

console.log("Keep extension ↔ app");
test("title variants cover the ways a date title is written", () => {
  const v = new Set<string>(titleVariants(day(2026, 11, 27)));
  for (const t of ["Nov 27.", "nov 27", "27 Nov", "27th Nov", "November 27", "27/11", "27-11", "2026-11-27", "Nov 27, 2026"]) assert.ok(v.has(normTitle(t)), t);
  const s = new Set<string>(titleVariants(day(2026, 9, 5)));
  for (const t of ["Sept 5.", "Sep 5", "Sep 05", "5th Sep", "05/09"]) assert.ok(s.has(normTitle(t)), t);
  assert.ok(!v.has("nov 28") && !v.has("dec 27"), "other days don't match");
});
test("1st/2nd/3rd/11th/22nd suffixes", () => {
  assert.ok(new Set<string>(titleVariants(day(2026, 11, 1))).has("1st nov"));
  assert.ok(new Set<string>(titleVariants(day(2026, 11, 2))).has("2nd nov"));
  assert.ok(new Set<string>(titleVariants(day(2026, 11, 11))).has("11th nov"));
  assert.ok(new Set<string>(titleVariants(day(2026, 11, 22))).has("22nd nov"));
});
test("extension payload → app decoder round-trips text, unicode and emoji", () => {
  const text = "Nov 27.\n1. Fix the build — urgent 🔥\n2. café ☕ meeting\n3. Hindi: आज का काम";
  const dec = decodeKeepHash("#keep=" + encodePayload("Nov 27.", text))!;
  assert.equal(dec.text, text); assert.equal(dec.title, "Nov 27.");
});
test("decoded note flows straight into the importer", () => {
  const dec = decodeKeepHash("#keep=" + encodePayload("Nov 27.", "Nov 27.\n1. alpha\n2. python - Day 7\n3. gamma"))!;
  assert.deepEqual(parseNote(dec.text).map((x) => [x.text, x.kind]), [["alpha", "task"], ["python - Day 7", "learn"], ["gamma", "task"]]);
});
test("junk, tampered or oversized links are rejected, never half-applied", () => {
  for (const bad of ["", "#keep=", "#keep=@@@", "#other=abc", "#keep=" + "A".repeat(50000), "#keep=" + Buffer.from('{"v":2,"x":"hi"}').toString("base64url"), "#keep=" + Buffer.from('{"v":1,"x":"   "}').toString("base64url"), "#keep=" + Buffer.from("not json").toString("base64url")]) {
    assert.equal(decodeKeepHash(bad), null, bad.slice(0, 20));
  }
});
test("Android share sheet: title + body from Keep become one note the importer understands", () => {
  const q = "?title=" + encodeURIComponent("Nov 27.") + "&text=" + encodeURIComponent("1. alpha\n2. python - Day 7\n3. gamma");
  const got = parseShare(q)!;
  assert.equal(got.title, "Nov 27.");
  assert.deepEqual(parseNote(got.text).map((x) => [x.text, x.kind]), [["alpha", "task"], ["python - Day 7", "learn"], ["gamma", "task"]]);
});
test("share: text-only shares work; a title already in the body isn't doubled; empty/no-text visits are ignored", () => {
  assert.equal(parseShare("?text=" + encodeURIComponent("buy milk\ncall bank"))!.text, "buy milk\ncall bank");
  assert.equal(parseShare("?title=Nov%2027.&text=" + encodeURIComponent("Nov 27.\n1. a"))!.text, "Nov 27.\n1. a");
  for (const none of ["", "?", "?title=Only%20a%20title", "?text=%20%20", "?foo=bar"]) assert.equal(parseShare(none), null, none);
  assert.equal(parseShare("?text=" + "x".repeat(30000))!.text.length, 20000);
});
console.log(`${n} extension-link tests passed`);
