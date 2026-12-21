![Cadence — Shift Reporting & Management](assets/Cadence.jpg)

# Cadence — Shift Reporting & Fair Scheduling

**Fairer shifts, simpler scheduling.**

Cadence is a shift reporting and scheduling platform that keeps workloads
fair and day-to-day coordination effortless — for staff and managers alike.

🌐 **Try it on the web:** https://cadence-web.ngnltet.org/

## Why Cadence?

Scheduling is rarely just a calendar problem. The same people end up with
the extra shifts, overlaps go unnoticed, and swap requests get lost in chat
threads. Cadence balances open and overlapping shifts against hours already
worked, hours scheduled, weekly targets, and approved time off — so the
roster is fair by default, not by luck.

## Features

- **Shift reporting** — Clock in, clock out, and hand over shifts, with net
  hours calculated automatically.
- **Manager verification** — Verify or flag reports, and approve schedule
  changes individually or with one-click **Accept All**.
- **Fairness engine** — Balances overlapping and open shifts using worked
  and scheduled hours, weekly targets, approved time off, and existing
  overlaps.
- **Change requests** — Request shift changes, swaps, drops, and claims, as
  well as time off, with managers approving or denying in-app.
- **Notifications** — Real-time updates so nobody misses a change that
  affects them.
- **Calendar sync** — Sync shifts to Google Calendar or export them as
  `.ics` files.
- **Team ledger** — Track team hours against targets in a shared,
  transparent ledger.

## Platforms

Cadence is available across platforms, all sharing the same backend:

| Platform | Get it |
| --- | --- |
| Web | https://cadence-web.ngnltet.org/ |
| Windows desktop (Rust + Tauri) | https://github.com/borisli713/Cadence-PC |
| Android (Kotlin + Jetpack Compose) | https://github.com/borisli713/Cadence-Mobile |

## Tech stack

- **Frontend:** React + TypeScript + Vite
- **Backend:** Firebase (Firestore + Firebase Auth)
- **Desktop:** Rust + Tauri v2
- **Mobile:** Kotlin + Jetpack Compose (Material 3)

## Getting started

```bash
bun install
bun run dev
```

Copy `.env.example` to `.env` and fill in your own Firebase configuration
before running locally.

## License

MIT
