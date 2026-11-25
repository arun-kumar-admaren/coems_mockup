# Worklog Checker

Checks the clients' COEMS worklogs against their leave in Timebutler, lists who has missing days, writes the Teams message for each person, and keeps a history of who was told and what they answered.

Everything runs in the browser page. Nothing is uploaded anywhere.

## Use it

1. Open `dist/Worklog-Checker.html` (double-click; works offline).
2. Drop the **COEMS worklog export** (.xlsx) and the **Timebutler calendar PDF** (one file per month; two if the period spans two months).
3. Check the period. Confirm or reject the days the app thinks are days off, and the part-timers it spots.
4. Open a person, copy the message (or open a Teams chat if you have filled in their e-mail), tick **Told**.
5. When they answer, pick **On leave** / **Holiday** / **Will update** and save. Leave and holiday days are remembered and not flagged again.
6. **Save check** keeps it in History. **Export Excel** writes the check, a day-by-day grid and the past checks.

People, saved checks and settings are stored in this browser. **Settings → Save backup** makes a file you can restore elsewhere.

## Rules

A Timebutler code only matters on a day with no hours. Leave-type codes (V, V*, V?, Vp, X, A, I, Ci, UL, PL, B) mean no reminder. Business trip, training, event, home office, office codes and half days still expect a log. Each code can be switched in Settings.

## Build and test

```
npm install        # once
npm run build      # writes dist/Worklog-Checker.html
npm test           # 23 tests; one reads the real October files from Downloads and is skipped if they are not there
node scripts/run-october.mjs <timebutler.pdf> <coems.xlsx> [from] [to]   # prints what the app would show
node scripts/serve.mjs   # local test server (used by the preview in .claude/launch.json)
```

Source is in `src/`: `logic.js` (dates, holidays, name matching, COEMS reading), `timebutler.js` + `pdf.js` (PDF reader), `check.js` (the check, messages, replies), `io.js` (files and Excel), `app.js` (the screen).
