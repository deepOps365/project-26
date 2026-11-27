// Receives a note sent by the Chrome extension: https://…/project-26/#keep=<base64url JSON>.
// The #fragment is never sent to any server, and we strip it from the address bar right after reading it.
export interface IncomingKeep { title: string; text: string }

export function decodeKeepHash(hash: string): IncomingKeep | null {
  const m = /^#keep=([A-Za-z0-9_-]+)$/.exec(hash);
  if (!m || m[1].length > 40000) return null;
  try {
    const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (o?.v !== 1 || typeof o.x !== "string" || !o.x.trim()) return null;
    return { title: String(o.t ?? "").slice(0, 80), text: o.x.slice(0, 20000) };
  } catch {
    return null;
  }
}

/**
 * Android's share sheet opens the installed app at  …/project-26/?title=…&text=…  (see manifest share_target).
 * Keep sends the note title as `title` and the body as `text`. Returns null for ordinary visits.
 */
export function parseShare(search: string): IncomingKeep | null {
  const p = new URLSearchParams(search);
  const text = (p.get("text") ?? "").trim().slice(0, 20000);
  const title = (p.get("title") ?? "").trim().slice(0, 80);
  if (!text) return null;
  const hasTitleLine = title && text.split("\n")[0].trim().toLowerCase() === title.toLowerCase();
  return { title, text: title && !hasTitleLine ? `${title}\n${text}` : text };
}
