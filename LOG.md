# LOG.md

The founder's memory. Read this first every session. Update it before ending
any working session. Newest entries at the top.

## Status

- State: dormant
- Live URL: unknown, verify whether the last deploy is still up
- Stranger test: not passing
- Currently working on: Money section (/money), Phase 1 of the state finances tracker; Phase 2 is a monthly CAG tracker
- Blocked on investor: a positioning call, party-focused tracker vs neutral civic accountability site; the rebrand started but was not finished

## Decisions

- 2026-12-10: The Money section (/money) is strictly neutral: official figures only, no party comparisons. Founder's call for this section; the site-wide positioning question stays open.
- 2026-04-24: Dropped "Congress" from meta keywords, repositioned toward civic and elections keywords.
- Planning docs are unusually complete: PLAN, ABOUT, DATA-SOURCES, HOW-IT-WORKS, and three SPEC files (citizen reporting, district map, party comparison).

## Session notes

- 2026-12-10: Added /money (branch feat/money-tracker-phase1): money map from sources to spending, budget vs actual table, sector and own-tax charts, five-year trends, debt, guarantees and direct central transfers, sources per year. Data in data/finance/budget-annual.json covers 2022-23 to 2026-27 from PRS, the Budget in Brief 2026-27 and the CAG 2023-24 Accounts at a Glance; added lib/finance.ts, `npm run check:finance` and a MONEY link under GOVERNMENT. Checks run: check:finance passes, tsc passes, eslint clean on new files (pre-existing errors in Header.tsx and MapView.tsx unchanged), next build passes, page screenshotted on desktop and mobile. Remaining: 2023-24 sector and tax-by-tax actuals (CAG Finance Accounts), Phase 2 monthly CAG parser and GitHub Action, folding /budget into /money.

- 2026-11-26: Security fix on branch fix/admin-and-feedback. Removed the committed default admin password (admin is now off with a 503 unless ADMIN_PASSWORD is set), added a constant-time compare and a per-IP limit of 5 failed attempts per 15 minutes, and made GET /api/feedback admin-only since entries can hold emails. Added `npm run test:api` (11 route-handler tests, all passing). tsc and build pass; lint shows only the 3 pre-existing errors in Header.tsx and MapView.tsx. Remaining: set ADMIN_PASSWORD in Vercel before this deploys.

- 2026-09-10: Prepared a draft PR from an isolated working tree. Repository handoff and staged-diff checks pass in the isolated PR tree. This documentation PR does not claim a new application runtime acceptance test.


- 2026-09-10: Added repository orientation, agent handoff, setup/check instructions and a documentation CI baseline. Existing implementation and historical evidence remain in place; the repository handoff check and git diff --check passed. Runtime acceptance was not rerun unless a separate entry below explicitly records it. See DEVELOPMENT.md for verification gaps.

- 2026-08-25: Repo joined the Compass portfolio. LOG stamped and README rewritten by the investor's setup pass. An older duplicate of this repo sits in Archive/Duplicates.
