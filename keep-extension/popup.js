import { encodePayload, scanTodayInPage, titleVariants } from "./match.js";

// Where your game lives. Change this if you host it somewhere else.
const APP_URL = "https://deepops365.github.io/project-26/";

const out = document.getElementById("out");
const actions = document.getElementById("actions");
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); kids.forEach((k) => n.append(k)); return n; };
const say = (...nodes) => { out.replaceChildren(...nodes); };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

async function main() {
  const now = new Date();
  const label = `${MONTHS[now.getMonth()]} ${now.getDate()}`;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = new URL(tab.url).hostname; } catch { /* no access */ }

  if (host !== "keep.google.com") {
    say(el("span", { className: "bad" }, "Open Google Keep first."), el("div", { className: "muted" }, "Switch to your keep.google.com tab, then click this extension again."));
    actions.append(el("a", { className: "btn alt", href: "https://keep.google.com", target: "_blank" }, "Open Google Keep"));
    return;
  }

  let res;
  try {
    [{ result: res }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scanTodayInPage, args: [titleVariants(now)] });
  } catch (e) {
    say(el("span", { className: "bad" }, "Couldn't read the Keep page."), el("div", { className: "muted" }, String(e.message || e)));
    return;
  }

  if (!res || res.notes.length === 0) {
    say(
      el("span", { className: "bad" }, `No note titled "${label}" found.`),
      el("div", { className: "muted" }, `I look for a note whose first line is today's date — e.g. "${label}", "${label}.", "${now.getDate()} ${MONTHS[now.getMonth()]}". Make sure the note is visible on the page (scroll to it, or open it), and that its title is the date.`),
    );
    return;
  }

  const text = res.notes.join("\n");
  const body = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const items = body.slice(1);
  say(
    el("span", { className: "ok" }, `Found “${body[0]}” — ${items.length} line${items.length === 1 ? "" : "s"}`),
    el("ol", {}, ...items.slice(0, 6).map((l) => el("li", {}, l.replace(/^(\d+[.)]|[-*•☐])\s*/, "")))),
    items.length > 6 ? el("div", { className: "muted" }, `…and ${items.length - 6} more`) : "",
    res.notes.length > 1 ? el("div", { className: "muted" }, `${res.notes.length} notes had today's date — combining them.`) : "",
  );
  const send = el("button", { className: "go" }, "Send to Project 26");
  send.onclick = async () => {
    await chrome.tabs.create({ url: `${APP_URL}#keep=${encodePayload(body[0], text)}` });
    window.close();
  };
  actions.append(send, el("div", { className: "muted", style: "margin-top:8px" }, "Only this note's text is sent, inside the link to your own app. You'll see a preview before anything is added."));
}

main().catch((e) => say(el("span", { className: "bad" }, "Something went wrong"), el("div", { className: "muted" }, String(e.message || e))));
