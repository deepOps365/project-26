// Finding "today's" note on the Google Keep page. Shared by the popup and unit tests.
// Keep has no API for this, so we read the text Keep has already drawn on the page you're looking at.

const SHORT = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const LONG = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const suffix = (n) => (n % 100 >= 11 && n % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
const pad = (n) => String(n).padStart(2, "0");

/** Every way a note title might spell today's date (lower-case, punctuation-free), e.g. "nov 27", "27th nov", "27/11". */
export function titleVariants(date = new Date()) {
  const d = date.getDate(), m = date.getMonth(), y = date.getFullYear(), mm = m + 1;
  const days = [String(d), pad(d), d + suffix(d)];
  const mons = [SHORT[m], LONG[m]];
  if (m === 8) mons.push("sept");
  const out = new Set();
  for (const day of days) for (const mon of mons) {
    out.add(`${mon} ${day}`); out.add(`${day} ${mon}`); out.add(`${mon} ${day} ${y}`); out.add(`${day} ${mon} ${y}`);
  }
  for (const a of [String(d), pad(d)]) for (const b of [String(mm), pad(mm)]) { out.add(`${a}/${b}`); out.add(`${a}-${b}`); out.add(`${a}/${b}/${y}`); }
  out.add(`${y}-${pad(mm)}-${pad(d)}`);
  return [...out];
}

/** Same normalisation the page scanner uses (kept here so it can be tested). */
export const normTitle = (s) => s.trim().toLowerCase().replace(/,/g, "").replace(/[.:;\s]+$/, "").replace(/\s+/g, " ");

/**
 * Runs INSIDE the Keep tab (injected by the popup), so it must be fully self-contained.
 * Finds notes whose first line is today's date and returns their text. Picks the tightest element holding each
 * note (a card or the open editor), never a container that merely includes it.
 */
export function scanTodayInPage(variants) {
  const set = new Set(variants);
  const norm = (s) => s.trim().toLowerCase().replace(/,/g, "").replace(/[.:;\s]+$/, "").replace(/\s+/g, " ");
  const found = [];
  let scanned = 0;
  for (const el of document.body.querySelectorAll("*")) {
    const raw = el.textContent;
    if (!raw || raw.length > 12000 || raw.length < 4) continue;
    const head = norm(raw.trimStart().split("\n")[0].slice(0, 40));
    // cheap pre-filter on textContent (no layout) before asking for innerText
    if (!set.has(head) && ![...set].some((v) => head.startsWith(v))) continue;
    scanned++;
    const text = el.innerText;
    if (!text) continue;
    const lines = text.split("\n").map((x) => x.trim()).filter(Boolean);
    if (lines.length < 2 || !set.has(norm(lines[0]))) continue;
    found.push(text.trim());
  }
  // keep only the tightest: drop any text that contains a shorter found text
  found.sort((a, b) => a.length - b.length);
  const kept = [];
  for (const t of found) if (!kept.some((k) => t.includes(k))) kept.push(t);
  return { notes: kept, scanned, pageHasKeepUi: !!document.querySelector("[aria-label='Search'], [placeholder='Search']") };
}

/** URL-safe base64 of {v,t,x} — carried in the #fragment, which browsers never send over the network. */
export function encodePayload(title, text) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, t: title, x: text }));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
