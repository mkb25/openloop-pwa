# OpenLoop — Life, Dev & Groceries (v1 Local PWA)

Greenfield **React.js + TypeScript + Vite PWA** built to demonstrate the **BMad Method** end-to-end:

- Brainstorm: [ideas.md](../_bmad-output/brainstorm-todo-list-bmad-demo/ideas.md)
- Initiative PRD: [prd-life-todo-pwa.md](../_bmad-output/initiative-life-todo-pwa/prd-life-todo-pwa/prd-life-todo-pwa.md)
- Lean Architecture Spine: [arch-life-todo-pwa.md](../_bmad-output/initiative-life-todo-pwa/arch-life-todo-pwa/arch-life-todo-pwa.md)

## Run locally

```powershell
cd e:\bmad\openloop-pwa
npm.cmd install
npm.cmd run dev
```

For production preview (including Service Worker offline shell registration):

```powershell
npm.cmd run build
npm.cmd run preview
```

## What's in v1
- **Groceries**: Time-windowed cycles (`Weekend`, `7 days`, `14 days`, or custom) with buy/mark-bought state and no pause-note clutter.
- **Dev list & Life (Books, Courses, Side Projects)**: Distinct open-loop model with statuses (`active`, `paused`, `blocked`, `done`), target deadlines, and one-line pause hooks. `blocked` items are intentionally parked (not abandoned) and stay out of urgent reminder queues.
- **Pick up where you left off** card at the top of daytime views surfacing stalled items + saved hook notes.
- **End of Day** tab with a distinct **dusk theme** (plus gentle banner after 6 PM) grouping pending groceries, open dev tasks, and personal goals.
- **`.ics` calendar export** for any open-loop item with a deadline.
- **Device-local persistence** (`localStorage` key `openloop.v1.state`) + one-click demo data reset.

## Step-by-step v2 roadmap
1. **JSON Export / Import Backup** in `src/utils/storage.ts`.
2. **Configurable End-of-Day hour** (replace `EOD_HOUR = 18` in `src/utils/dates.ts` with a preference).
3. **Background Web Push notifications** — add VAPID push subscription handling in `public/sw.js` + lightweight push backend worker.
4. **Cross-device sync** (desktop ↔ mobile) — swap `src/utils/storage.ts` internals for an async repository backed by your chosen cloud DB or CRDT sync.
5. **Quick-capture mobile shortcuts** — PWA share target / home-screen shortcuts.
