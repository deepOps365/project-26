import assert from "node:assert/strict";
import { buildKeepText, noteTitle, parseNote } from "../src/lib/keep";
import type { WorkTask } from "../src/lib/types";

let n = 0;
const test = (name: string, fn: () => void) => { fn(); n++; console.log("  ✓", name); };
const texts = (s: string) => parseNote(s).map((x) => x.text);

console.log("Keep bridge (sample text is invented — no real work data)");
test("a daily numbered note: the date title is dropped, numbering stripped", () => {
  const note = "Nov 21.\n1. Find more cost optimisation opportunities.\n2. TICKET-101 - plan, implement, verify.\n3. new ticket - submit after edit.\n4. python - Day 7.\n5. understand pipeline architecture.";
  assert.deepEqual(texts(note), ["Find more cost optimisation opportunities.", "TICKET-101 - plan, implement, verify.", "new ticket - submit after edit.", "python - Day 7.", "understand pipeline architecture."]);
});
test("time-style titles and unnumbered headings are ignored when the list is numbered", () => {
  assert.deepEqual(texts("5:45 pm.\n1. 15 mins - birthday plan.\n2. call vendor."), ["15 mins - birthday plan.", "call vendor."]);
  assert.deepEqual(texts("21 days.\n1. walk, bath, get ready.\n2) revise notes"), ["walk, bath, get ready.", "revise notes"]);
});
test("checklists: open items imported, checked items and 'completed items' skipped", () => {
  const note = "Sept 9.\n☐ Python.\n☐ AWS SAA.\n2 completed items\n☑ Terraform destroy for S3.\n☑ New ci/cd workflow app.";
  assert.deepEqual(texts(note), ["Python.", "AWS SAA."]);
  assert.deepEqual(texts("- [ ] write tests\n- [x] already done\n- [ ] ship it"), ["write tests", "ship it"]);
});
test("plain lines (no numbering) each become an item; a leading date title is dropped", () => {
  assert.deepEqual(texts("Nov 27.\nBuy milk\nCall bank"), ["Buy milk", "Call bank"]);
  assert.deepEqual(texts("Buy milk\n\nCall bank"), ["Buy milk", "Call bank"]);
});
test("study items are suggested as learning quests with a sensible topic; work items stay tasks", () => {
  const r = parseNote("1. TICKET-9 - fix build\n2. python - Day 7\n3. AWS SAA - 10 qns\n4. leetcode 2 problems\n5. cka mock exam");
  assert.deepEqual(r.map((x) => [x.kind, x.topic]), [["task", "python"], ["learn", "python"], ["learn", "aws"], ["learn", "problem"], ["learn", "kubernetes"]]);
});
test("duplicates collapse, long lines are capped, empty input is safe", () => {
  assert.equal(parseNote("1. same\n2. SAME\n3. other").length, 2);
  assert.equal(parseNote("1. " + "x".repeat(400))[0].text.length, 140);
  assert.deepEqual(parseNote("   \n\n"), []);
});
test("export: numbered plan ordered by priority, titled like a daily note", () => {
  const T = (id: string, title: string, priority: WorkTask["priority"], doneOn?: string, win?: string): WorkTask => ({ id, title, priority, createdOn: "2026-11-27", doneOn, win });
  const tasks = [T("a", "low thing", "low"), T("b", "urgent thing", "high"), T("c", "middle thing", "medium"), T("d", "finished thing", "high", "2026-11-27", "shipped it")];
  const plan = buildKeepText(tasks, "2026-11-27", "plan");
  assert.equal(plan.title, "Nov 27."); assert.equal(plan.count, 3);
  assert.equal(plan.body, "1. urgent thing\n2. middle thing\n3. low thing");
  const done = buildKeepText(tasks, "2026-11-27", "done");
  assert.equal(done.body, "1. finished thing — shipped it"); assert.equal(done.title, "Nov 27. done");
  assert.equal(noteTitle("2027-01-05"), "Jan 5.");
});
test("round trip: what we export, we can import again", () => {
  const tasks: WorkTask[] = ["alpha", "beta", "gamma"].map((t, i) => ({ id: String(i), title: t, priority: "medium", createdOn: "2026-11-27" }));
  const out = buildKeepText(tasks, "2026-11-27", "plan");
  assert.deepEqual(parseNote(`${out.title}\n${out.body}`).map((x) => x.text), ["alpha", "beta", "gamma"]);
});
console.log(`${n} keep tests passed`);
