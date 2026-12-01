# MindWell

A personal wellness frontend for daily check-ins, small habits, journaling, and mindful breathing.

## Run the project

Open this folder in VS Code and use Live Server on `index.html`. Alternatively, open a terminal in this folder and run:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Visit http://127.0.0.1:8765. With Node installed, `npm start` runs the same server and `npm test` runs the small regression check. There are no npm dependencies and no install step.

Opening `index.html` directly also displays the project, but browser storage behavior for file URLs varies. A local server is recommended so all five pages share one origin and their saved data reliably.

## Features

- Overview with real check-in data, a seven-day mood chart, and interactive habit checkboxes.
- Daily check-in with five moods, a stress slider, sleep hours, and four habits.
- One check-in per local calendar day. Saving again updates that day.
- Journal with writing prompts, a word count, saved entries, and individual deletion.
- One-minute breathing exercise: inhale for four seconds, hold for four, and exhale for four, repeated five times.
- Responsive layouts, keyboard focus styles, native form validation, and reduced-motion support.
- Local SVG artwork and system fonts. No external fonts, assets, APIs, or frameworks.

## File guide

| File | Purpose |
| --- | --- |
| `index.html` | Overview page and dashboard placeholders |
| `tracker.html` | Daily check-in form |
| `wellness.html` | Journal, saved entries, and breathing exercise |
| `style.css` | Shared theme, layouts, components, and media queries |
| `script.js` | Shared data functions and page-specific interaction functions |
| `assets/` | Local botanical illustration and favicon |
| `tests.js` | Small Node regression check; not loaded by the website |
| `VIVA-GUIDE.md` | Explanation and suggested demonstration |
| `object.js` | Original unrelated practice file, retained and unused |

## Data and limitations

The `mindwell-data` localStorage key stores a JSON object with `checkins`, `entries`, and `goals`. There is no server, login, cloud backup, encryption, or medical scoring. Data belongs to this browser profile and origin; anyone using that profile may see it. Do not use real sensitive information in a classroom demo. “About your data” explains storage and lets the user clear only MindWell data after confirmation. Clearing browser data also removes saved entries. If storage is blocked or full, forms retain input and display an error.

The dashboard intentionally starts empty instead of presenting sample data as real history. The chart leaves days without a check-in blank. Habits can be recorded before a full check-in.

## Design customization

Change the colors in `:root` at the top of `style.css`. Upright system type and dark labels keep the cards easy to scan. CSS Grid handles columns; Flexbox aligns small groups. Media queries adapt the sidebar and cards for tablets and phones.

## History and weekly planner

Open History after saving a check-in. Select the last 7 days, last 30 days, or all dates. The page reads the same dated records as the overview. A day with only habits is labeled accordingly.

Open Weekly planner, enter a small goal and choose a date. The planner opens that week automatically. Tick the goal to complete it, browse weeks with the arrows, or delete the goal after confirmation. Each goal stores its ID, text, planned date and completion state. Older saved records start with an empty goals list.

## Interactive activities

The sensory reset guides users through three observations and can be replayed. Planner idea cards fill the existing goal form so users can edit the text and select a date before saving. The forest photograph is bundled locally (Unsplash image photo-1441974231531-c6227db76b6e).
