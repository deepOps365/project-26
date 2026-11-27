// Google Keep bridge — copy/paste based. Keep has no API usable from a web page for personal/work accounts
// (its API is Workspace-admin only, create/list/delete, no edit), so we parse text you paste from a note and
// format text you can paste or share back. Nothing leaves your browser.
import { addDays, parseISO, type ISODate } from "./dates";
import type { TopicId, WorkTask } from "./types";

export interface ParsedItem { text: string; kind: "task" | "learn"; topic: TopicId }

const MARKER = /^(?:\s*(?:[-*•▪◦·]|\d{1,3}[.)]|\[[ xX]?\]|[☐☑✓✔])\s*)+/;
const CHECKED = /^\s*(?:[-*•▪◦·]\s*)?(?:\[[xX]\]|[☑✓✔])/;
const DATEISH = /^(?:[A-Za-z]{3,9}\.?\s+\d{1,2}(?:st|nd|rd|th)?\.?|\d{1,2}\s+[A-Za-z]{3,9}\.?|\d{1,2}[:.]\d{2}\s*(?:am|pm)?\.?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)$/i;
const COMPLETED_LABEL = /^\+?\s*\d+\s+completed items?$/i;
const LEARN_RE = /\b(python|saa|cka|leetcode|udemy|course|learning)\b/i;

export function guessTopic(text: string): TopicId {
  if (/leetcode|dsa|puzzle/i.test(text)) return "problem";
  if (/cka|kubernetes|k8s/i.test(text)) return "kubernetes";
  if (/terraform/i.test(text)) return "terraform";
  if (/aws|saa/i.test(text)) return "aws";
  if (/system design/i.test(text)) return "sysdesign";
  if (/\b(ai|llm|aiops|mlops)\b/i.test(text)) return "ai";
  if (/devops|pipeline|ci\/cd/i.test(text)) return "devops";
  return "python";
}

/**
 * Turn a pasted Keep note into items. Understands numbered lists ("1. …", "2) …"), bullets and checklists
 * ("☐ …", "[ ] …"). Checked-off items and "N completed items" are skipped; a date/time title line is dropped.
 */
export function parseNote(raw: string, max = 60): ParsedItem[] {
  const lines = raw.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean)
    .filter((l) => !COMPLETED_LABEL.test(l))
    .map((l) => ({ marked: MARKER.test(l), checked: CHECKED.test(l), text: l.replace(MARKER, "").trim() }))
    .filter((l) => !l.checked && l.text.length > 0);
  const anyMarked = lines.some((l) => l.marked);
  const pool = anyMarked ? lines.filter((l) => l.marked) : lines.filter((l, i) => !(i === 0 && DATEISH.test(l.text)));
  const seen = new Set<string>();
  const out: ParsedItem[] = [];
  for (const l of pool) {
    const text = l.text.slice(0, 140);
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ text, kind: LEARN_RE.test(text) ? "learn" : "task", topic: guessTopic(text) });
    if (out.length >= max) break;
  }
  return out;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Nov 27." — the title style used for daily notes. */
export const noteTitle = (date: ISODate) => { const d = parseISO(date); return `${MONTHS[d.getMonth()]} ${d.getDate()}.`; };

const RANK = { high: 0, medium: 1, low: 2 } as const;

export function buildKeepText(tasks: WorkTask[], date: ISODate, mode: "plan" | "done"): { title: string; body: string; count: number } {
  const list = mode === "plan"
    ? tasks.filter((t) => !t.doneOn).sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.createdOn.localeCompare(b.createdOn))
    : tasks.filter((t) => t.doneOn === date);
  const body = list.map((t, i) => `${i + 1}. ${t.title}${mode === "done" && t.win ? ` — ${t.win}` : ""}`).join("\n");
  return { title: mode === "plan" ? noteTitle(date) : `${noteTitle(date)} done`, body, count: list.length };
}
export { addDays };
