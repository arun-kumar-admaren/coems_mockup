# Worklog Checker

Checks the clients' COEMS worklogs against their leave in Timebutler, lists who has missing days, writes the Teams message for each person, and keeps a history of who was told and what they answered.

It runs on your computer only. Nothing is uploaded anywhere, and the page is not allowed to contact any outside address.

## Start it

Double-click the **Worklog Checker** shortcut on your desktop (made by `scripts/make-shortcut.ps1`, or start `Start Worklog Checker.bat` yourself). A small window stays in the taskbar while it runs, and your browser opens the app. Use **Quit** (top right) to stop it.

Its data lives in its own database: `Documents\WorklogChecker\worklog.db`, plus a copy of it once a day in `Documents\WorklogChecker\backups\` (the last 14 days). To use another folder, set the `WLC_DATA_DIR` environment variable; to use another port, `WLC_PORT` (default 47831).

You can still open `dist/Worklog-Checker.html` directly. It then saves in the browser only (the top bar says so), which is fine for a quick look but not for real use.

## Use it

1. Drop the **COEMS worklog export** (.xlsx) and the **Timebutler calendar PDF** (one file per month; two if the period spans two months).
2. Check the period. Confirm or reject the days the app thinks are days off, and the part-timers it spots.
3. Open a person, copy the message (or open a Teams chat if you filled in their e-mail), tick **Told**.
4. When they answer, pick **On leave** / **Holiday** / **Will update** and save. Leave and holiday days are remembered and not flagged again.
5. **Save check** keeps it in History. **Export Excel** writes the check, a day-by-day grid and the past checks.

**Settings → Save backup** writes a file with the people, checks and settings. It can be restored in either mode, so it also moves data from the old browser-only file into the database.

## Rules

A Timebutler code only matters on a day with no hours. Leave-type codes (V, V*, V?, Vp, X, A, I, Ci, UL, PL, B) mean no reminder. Business trip, training, event, home office, office codes and half days still expect a log. Each code can be switched in Settings.

## Build, test, develop

Needs Node 22.13 or newer (it uses the SQLite built into Node, so nothing else is installed).

```
npm install        # once
npm run build      # writes dist/Worklog-Checker.html (the page the app serves)
npm run app        # starts the app and opens the browser
npm test           # unit tests: logic, Excel export, database, local server
node scripts/run-october.mjs <timebutler.pdf> <coems.xlsx> [from] [to]   # prints what the app would show for real exports
powershell -ExecutionPolicy Bypass -File scripts\make-shortcut.ps1       # desktop shortcut
```

- `src/` is the page: `logic.js` (dates, holidays, name matching, COEMS reading), `timebutler.js` + `pdf.js` (PDF reader), `check.js` (the check, messages, replies), `io.js` (files and Excel), `store.js` (saving), `app.js` (the screen).
- `server/` is the local app: `db.mjs` (SQLite schema, saving, daily backups), `http.mjs` (the web server and its safety checks), `main.mjs` (start-up).
- `scripts/dev-app.mjs` is a test copy of the app with a throwaway database; the preview in `.claude/launch.json` uses it.
