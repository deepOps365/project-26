# Project 26 — Keep importer (Chrome extension)

One click on your laptop: finds **today's dated note** in Google Keep and sends its tasks to your Project 26 app.

Google Keep has no API a web app can use, so this reads the text Keep has already drawn in the tab you are looking at — only when you click it.

## Install (2 minutes, once)
1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this `keep-extension` folder.
4. Click the puzzle-piece icon in the toolbar and **pin** "Project 26 — Keep importer".

## Every day
1. In Google Keep, write your note with **today's date as the title** (e.g. `Nov 27.`) and your tasks as a list.
2. Keep that Keep tab open and visible, then click the extension icon.
3. It shows what it found. Click **Send to Project 26**.
4. Your app opens with a preview — change or skip lines, then **Add**.

Date titles it recognises: `Nov 27`, `Nov 27.`, `27 Nov`, `27th Nov`, `November 27`, `27/11`, `2026-11-27` (any capitalisation).

## Privacy
- Permissions: only `activeTab` and `scripting` — it can read a tab only after you click it.
- Only the matching note's text is sent, inside the `#…` part of the link to your own app. That part of a URL is never sent to any server.
- No analytics, no network calls other than opening your app.

## If it can't find your note
- The note must be on the page: scroll to it, or open it. Keep only draws notes you can reach.
- The **first line** (title) must be the date. A note titled "Meeting Nov 27" won't match.
- Keep changes its page layout from time to time. This matches on *text*, not on Keep's internal class names, so it should survive that — but if it ever stops working, the "Paste from clipboard" button in the app still does the same job in two taps.

## Different address?
If you host the app somewhere else, change `APP_URL` at the top of `popup.js`.

## Phone
Chrome on Android doesn't support extensions. On your phone use the app's Work quest → **Google Keep** → *Paste from clipboard*.
