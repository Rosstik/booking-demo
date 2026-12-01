# Booking confirmation: shorter visits demo

Test task: a customer has booked a 60-minute hearing test and is on the confirmation page.
Up to three optional questions can switch the visit to 30 minutes.

**Rule:** 30 minutes only when the customer does not wear hearing aids **and** either wants a quick check
or brings a hearing-test result from the last 12 months. Hearing-aid advice, existing hearing aids,
incomplete or skipped answers keep the full hour.

## How it is built

| Part | What |
|---|---|
| UI | React 19, Vite, TypeScript, Tailwind CSS 4, shadcn/ui-style components (cva + tailwind-merge) |
| State | TanStack Query (booking, optimistic update with rollback), Zustand (language, tracked events), React Hook Form + Zod |
| Rules | `src/domain/rules.ts`: rules are **data** validated by a Zod schema, evaluated top-down, shared by UI and API |
| API | Hono on Cloudflare Pages Functions (`functions/api/[[route]].ts` → `src/api/app.ts`). The server re-runs the rules and never trusts a duration from the client; it checks the store calendar for conflicts and returns the freed slot |
| Tracking | Every answer and the switch go to `window.dataLayer` (`booking_question_answered`, `booking_duration_switched`) |
| Tests | Vitest: table-driven rule tests + API tests. Playwright: e2e on desktop and Pixel 7 |

KPIs this enables: share of confirmation pages with ≥1 answer, share of visits shortened,
extra bookable slots per store per week, no-show/overrun rate of short vs. full visits.

## Run

```bash
npm install
npm run dev          # UI + API on http://localhost:5173
npm test             # Vitest
npm run e2e          # Playwright
npm run build        # static build to dist/, functions/ deploy with Cloudflare Pages
```

Demo data only: store, specialist and bookings are made up. In production the booking and calendar
come from the booking service (e.g. MongoDB), and the rule config would be stored per store.

Built with Claude Code as the coding assistant; every line reviewed by Ross Honcharuk.
