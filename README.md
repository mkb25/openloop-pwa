# OpenLoop

> A calm, local-first **React + TypeScript PWA** that stops treating groceries, engineering tasks, and personal goals like identical checkboxes.

Built to demonstrate the **BMad Method** end-to-end on a real developer's daily workflow — **zero dedicated backend**, optional **Google Calendar + Google Drive sync**, and installable on both desktop and mobile.

---

## Screenshots

### Home — Light Mode
![OpenLoop Home Light Mode](docs/screenshots/home-light.png)

### Home — Dark Mode
![OpenLoop Home Dark Mode](docs/screenshots/home-dark.png)

### End of Day — Distinct Dusk Mode
![OpenLoop End of Day Dusk Mode](docs/screenshots/end-of-day.png)

---

## Why OpenLoop is different

Generic todo apps flatten everything into `{ title, done }`. Real life has distinct shapes:

- **Groceries (time-windowed):** Household items inside a selectable cycle (**Weekend**, **1 week**, **14 days**, or custom). No narrative timelines, no pause notes — just buy or mark bought before the window closes.
- **Dev list (issue ledger):** Compact monospace task rows with statuses: `active`, `paused`, **`blocked`** *(intentionally parked, not abandoned)*, and `done`.
- **Life (books, courses, side projects):** Editorial serif cards that capture **one-line pause hooks** — *where you stopped and what pulls you back* — so returning takes seconds instead of guesswork.
- **Home (command center):** Summary strip, **Deadline Near & Overdue** spotlight, ongoing/paused loops, groceries, and calm blocked items in one view.
- **End of Day (evening ritual):** Dedicated obsidian-indigo & amber dusk tab (with configurable after-hour banner, **4 PM – 10 PM**) that surfaces what remains tonight while keeping `blocked` items quietly out of the nag queue.

---

## Key Features

- **Local-first & offline shell:** Runs immediately in the browser (`localStorage` key `openloop.v1.state`) with PWA manifest and service worker shell caching.
- **Zero-backend Google Sync (optional):**
  - Single client-side **Google Identity Services** OAuth sign-in.
  - **Google Drive (`appDataFolder`)** syncs your full state (`openloop-state.json`) invisibly between desktop and mobile, with automatic pull-on-connect.
  - **Google Calendar (`OpenLoop` calendar)** syncs `active`/`paused` deadlines (including your pause hook in the event description) and removes `blocked`/`done` alerts automatically.
  - **Clickable avatar sync ring:** Green = synced · Amber = unsynced changes · Pulsing blue = syncing.
- **Three distinct themes:** Neutral **Light**, neutral charcoal **Dark** (persisted independently in `openloop.v1.theme`), and obsidian-amber **Dusk** exclusively for **End of Day**.
- **Quick-Add widget (`+`)** on **Home** for 3-second capture of groceries, dev tasks, or life goals.
- **`.ics` calendar export** for any open-loop item with a deadline.
- **Responsive layout:** `236px` desktop sidebar; sticky mobile header + 5-tab bottom navigation dock (`≤ 860px`).

---

## Quick Start

```bash
npm install
npm run dev
```

Production build & preview (enables Service Worker registration):

```bash
npm run build
npm run preview
```

---

## Optional: Enable Google Calendar & Drive Sync

No backend server or client secret required:

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable **Google Drive API** and **Google Calendar API**.
2. Configure the OAuth consent screen (**External**) and add your own Gmail address under **Test users**.
3. Create an **OAuth Client ID** (**Web application**) and add your authorized JavaScript origins:
   - `http://localhost:5173` (local dev)
   - Your deployed `https://...` URL (production)
4. Copy `.env.example` to `.env` and add your Client ID:

```env
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

5. Restart `npm run dev` and click **Connect Google** in the sidebar (or mobile header).

---

## Install on Mobile (PWA)

1. Deploy `openloop-pwa/` (`npm run build` → `dist/`) to any free HTTPS host (**Vercel**, **Netlify**, or **Cloudflare Pages**) and set `VITE_GOOGLE_CLIENT_ID` in the host's environment variables.
2. **Android (Chrome):** Open your deployed URL → **⋮ menu → Install app**.
3. **iPhone (Safari):** Open your deployed URL → **Share → Add to Home Screen**.

---

## Pending v2 Roadmap

- **Recurring Daily End-of-Day Calendar Check-In** — toggle a single recurring daily reminder at your chosen `eodHour` inside the `OpenLoop` Google Calendar.
- **Mobile Quick-Capture & PWA Shortcuts** — `manifest.webmanifest` shortcuts (*Add Grocery*, *Open End of Day*) + production HTTPS install verification.
- **JSON Export / Import Backup** *(on hold)* — one-click offline backup/restore for local-only users.

---

## Tech Stack

- **React 18** + **TypeScript (strict)** + **Vite 6**
- Zero UI framework bloat — custom CSS design system with semantic theme tokens
- **Google Identity Services**, **Drive v3 `appDataFolder`**, and **Calendar v3 API**

---

## License

Personal project — MIT.
