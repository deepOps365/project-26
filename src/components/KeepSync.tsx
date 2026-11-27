"use client";

import { useEffect, useMemo, useState } from "react";
import { TOPICS } from "@/lib/content/skills";
import { buildKeepText, parseNote } from "@/lib/keep";
import { sfx } from "@/lib/sound";
import { useGame } from "@/lib/store";
import type { Priority, TopicId } from "@/lib/types";
import { Icon } from "./Icon";
import { Modal, Segmented, cx } from "./ui";

type Row = { text: string; kind: "task" | "learn" | "skip"; topic: TopicId; dup: boolean };

function ImportTab({ onDone, initialRaw }: { onDone: () => void; initialRaw?: string }) {
  const tasks = useGame((s) => s.state.tasks);
  const [raw, setRaw] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [priority, setPriority] = useState<Priority>("medium");
  const [msg, setMsg] = useState("");
  const open = useMemo(() => new Set(tasks.filter((t) => !t.doneOn).map((t) => t.title.trim().toLowerCase())), [tasks]);

  const onPaste = (v: string) => {
    setRaw(v); setMsg("");
    setRows(parseNote(v).map((p) => { const dup = open.has(p.text.toLowerCase()); return { text: p.text, kind: dup ? "skip" : p.kind, topic: p.topic, dup }; }));
  };
  const patch = (i: number, p: Partial<Row>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x)));
  useEffect(() => { if (initialRaw) onPaste(initialRaw); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const fromClipboard = async () => {
    try { const t = await navigator.clipboard.readText(); if (t.trim()) onPaste(t); else setMsg("The clipboard is empty — copy your Keep note first."); }
    catch { setMsg("Couldn't read the clipboard here — paste into the box below instead."); }
  };
  const nTask = rows.filter((r) => r.kind === "task").length, nLearn = rows.filter((r) => r.kind === "learn").length;

  const add = () => {
    const g = useGame.getState();
    rows.forEach((r) => { if (r.kind === "task") g.addTask(r.text, priority); else if (r.kind === "learn") g.addLearnQuest(r.text, r.topic); });
    sfx("xp");
    setMsg(`Added ${nTask} task${nTask === 1 ? "" : "s"}${nLearn ? ` and ${nLearn} learning quest${nLearn === 1 ? "" : "s"}` : ""}.`);
    setRaw(""); setRows([]);
    setTimeout(onDone, 900);
  };

  return (
    <div className="space-y-3.5">
      <ol className="text-xs text-mist space-y-1 list-decimal pl-4">
        <li>Open your note in Google Keep.</li>
        <li>Select the text of the list and copy it (on a laptop click in the note, then Cmd/Ctrl+A, Cmd/Ctrl+C).</li>
        <li>Paste it below.</li>
      </ol>
      <button className="btn btn-sm" onClick={fromClipboard}><Icon name="copy" size={14} />Paste from clipboard</button>
      <textarea className="input" rows={6} placeholder={"Paste your Keep note here…\n\nNov 27.\n1. First task\n2. Second task"} value={raw} onChange={(e) => onPaste(e.target.value)} aria-label="Pasted Keep note" />
      {rows.length > 0 && (
        <>
          <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
            {rows.map((r, i) => (
              <li key={i} className={cx("rounded-xl bg-black/25 ring-1 ring-white/5 p-2.5", r.kind === "skip" && "opacity-55")}>
                <div className="text-sm leading-snug break-words">{r.text}</div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <select className="input !w-auto !min-h-9 !py-1.5 !text-sm" value={r.kind} onChange={(e) => patch(i, { kind: e.target.value as Row["kind"] })} aria-label={`What to do with: ${r.text}`}>
                    <option value="task">Work task</option><option value="learn">Learning quest</option><option value="skip">Skip</option>
                  </select>
                  {r.kind === "learn" && (
                    <select className="input !w-auto !min-h-9 !py-1.5 !text-sm" value={r.topic} onChange={(e) => patch(i, { topic: e.target.value as TopicId })} aria-label="Topic">
                      {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  )}
                  {r.dup && <span className="text-[11px] text-fog">already on your list</span>}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-xs text-fog flex items-center gap-2">Task priority
              <select className="input !w-auto !min-h-9 !py-1.5" value={priority} onChange={(e) => setPriority(e.target.value as Priority)} aria-label="Priority for imported tasks">
                <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
              </select>
            </label>
            <div className="flex-1" />
            <button className="btn btn-gold" disabled={nTask + nLearn === 0} onClick={add}><Icon name="plus" size={16} />Add {nTask + nLearn} to my plan</button>
          </div>
          <p className="text-[11px] text-fog">Study-sounding lines are suggested as <b className="text-mist">learning quests</b> (you finish those by writing what you built). Change any line, or Skip it.</p>
        </>
      )}
      {raw.trim() && rows.length === 0 && <p className="text-sm text-mist">Couldn&apos;t find any list items in that text.</p>}
      {msg && <p className="text-sm text-jade-400">{msg}</p>}
    </div>
  );
}

function SendTab() {
  const tasks = useGame((s) => s.state.tasks);
  const today = useGame((s) => s.today);
  const [mode, setMode] = useState<"plan" | "done">("plan");
  const [note, setNote] = useState("");
  const out = useMemo(() => buildKeepText(tasks, today, mode), [tasks, today, mode]);
  const full = `${out.title}\n${out.body}`;
  const canShare = typeof navigator !== "undefined" && !!navigator.share;
  const copy = async () => { try { await navigator.clipboard.writeText(full); setNote("Copied — paste it into a new Keep note."); sfx("tap"); } catch { setNote("Couldn't copy automatically — select the text and copy it."); } };
  const share = async () => { try { await navigator.share({ title: out.title, text: out.body }); } catch { /* cancelled */ } };
  return (
    <div className="space-y-3.5">
      <Segmented value={mode} onChange={(m) => { setMode(m); setNote(""); }} options={[{ value: "plan", label: "Today's plan" }, { value: "done", label: "Done today" }]} />
      {out.count === 0 ? (
        <p className="text-sm text-mist">{mode === "plan" ? "No open tasks to send. Add some first." : "Nothing completed today yet."}</p>
      ) : (
        <pre className="text-sm text-parchment bg-black/30 ring-1 ring-white/8 rounded-xl p-3.5 whitespace-pre-wrap break-words font-sans max-h-56 overflow-y-auto">{full}</pre>
      )}
      <div className="flex gap-2 flex-wrap">
        <button className="btn btn-gold" disabled={out.count === 0} onClick={copy}><Icon name="copy" size={16} />Copy</button>
        {canShare && <button className="btn" disabled={out.count === 0} onClick={share}><Icon name="share" size={16} />Share to Keep…</button>}
        <a className="btn" href="https://keep.google.com" target="_blank" rel="noopener noreferrer"><Icon name="lightbulb" size={16} />Open Keep</a>
      </div>
      {note && <p className="text-sm text-jade-400">{note}</p>}
      <p className="text-[11px] text-fog">On Android, <b className="text-mist">Share to Keep…</b> opens your share sheet — pick Keep and it creates the note (title and numbered list) in one tap. On a laptop, Copy then paste into a new Keep note.</p>
    </div>
  );
}

export function KeepSync({ open, onClose, initialRaw, heading }: { open: boolean; onClose: () => void; initialRaw?: string; heading?: string }) {
  const [tab, setTab] = useState<"import" | "send">("import");
  return (
    <Modal open={open} onClose={onClose} title={heading ?? "Google Keep"} wide>
      <div className="space-y-4">
        <Segmented value={tab} onChange={setTab} options={[{ value: "import", label: "Import from Keep" }, { value: "send", label: "Send to Keep" }]} />
        {tab === "import" ? <ImportTab onDone={onClose} initialRaw={initialRaw} /> : <SendTab />}
        <p className="text-[11px] text-fog border-t border-white/5 pt-3">Why copy &amp; paste? Google Keep has no way for a web app like this to read or write your notes (its API is for Workspace admins only and can&apos;t edit notes). Everything here stays in your browser.</p>
      </div>
    </Modal>
  );
}
