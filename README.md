# Momentum OS v0.9 (UI-only)

Momentum OS is a local-first planning app for projects, milestones, weekly steps, velocity, and Google Calendar via `.ics` export.

## Stack

- React + TypeScript + Vite
- Hash routing (`#/...`) for static hosting
- Local storage persistence (`momentum_os_v1`)
- Playwright E2E scaffolding

## Run

```bash
npm install
npm run dev
```

## Google Sign-In setup (optional)

- Preferred: set `VITE_GOOGLE_CLIENT_ID` in your shell or `.env.local`.
- Alternative: place your Google OAuth Web JSON file in the project root as `client_secret_*.json`.
- The Vite config auto-detects `web.client_id` from that file for local dev/build.
- Keep the JSON file out of git (already ignored in `.gitignore`).

## Build

```bash
npm run build
```

## E2E tests

```bash
npx playwright install chromium
npm run test:e2e
```

## Core implemented areas

- Projects dashboard with primary project support
- Project detail tabs: Goal / Milestones / This Week
- Weekly planning and weekly review pages
- Weekly steps with status/schedule fields
- JSON import/export with merge or replace modes
- CSV export
- ICS export with `VALARM` reminders and check-in deep links
- Local logs and Debug page
- Settings including default reminder and deep-link options

## Dev reset

- Use `?e2eReset=true` once in URL to clear local storage and start clean.

## Deploy

- GitHub Actions workflow included at `.github/workflows/ci.yml` for test/build/pages deploy.
