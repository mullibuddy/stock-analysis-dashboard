---
phase: 1
slug: foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-21
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None (manual curl + TypeScript compiler — no Jest/Vitest in Phase 1) |
| **Config file** | N/A |
| **Quick run command** | `npx tsc --noEmit` |
| **Full suite command** | `npx tsc --noEmit && npm run build` |
| **Estimated runtime** | ~2 minutes (curl checks) + ~30 seconds (tsc) |

---

## Sampling Rate

- **After every task commit:** Run `npx tsc --noEmit` — must be zero errors before moving to next task
- **After task 01-03:** Full curl test suite (5 checks, ~2 minutes)
- **Before `/gsd:verify-work`:** All curl checks pass + `npm run build` green + both API routes show as `λ` (dynamic) in build output

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | Status |
|---------|------|------|-------------|-----------|-------------------|--------|
| scaffold | 01 | 1 | SETUP-01 | manual | `ls tailwind.config.js && ls app/ && ls tsconfig.json` | ⬜ pending |
| env-vars | 01 | 1 | SETUP-02 | manual | `npm run build && grep -r "FINNHUB" .next/static/` | ⬜ pending |
| types | 02 | 1 | SETUP-03 | compiler | `npx tsc --noEmit` | ⬜ pending |
| finnhub-lib | 02 | 1 | SETUP-04 | manual | `curl "http://localhost:3000/api/stock-data?ticker=AAPL"` | ⬜ pending |
| anthropic-client | 02 | 1 | SETUP-05 | manual | AI stub returns 200 (see DATA-05) | ⬜ pending |
| stock-data-route | 03 | 2 | DATA-01 | manual | Response contains all 7 keys non-null | ⬜ pending |
| ticker-validation | 03 | 2 | DATA-02 | manual | `curl ".../api/stock-data?ticker=FAKEXXXX"` → 404 | ⬜ pending |
| null-guards | 03 | 2 | DATA-03 | manual | No crash on zero/null Finnhub values | ⬜ pending |
| cache-no-store | 03 | 2 | DATA-04 | manual | Build output shows `λ` routes, not `○` | ⬜ pending |
| ai-stub | 04 | 2 | DATA-05 | manual | POST `/api/ai-analysis` returns correct JSON shape | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

None — Phase 1 uses manual curl validation only. No test infrastructure needs to be created before implementation begins.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| All 7 endpoints return data | DATA-01 | Live API call required | `curl "http://localhost:3000/api/stock-data?ticker=AAPL"` — check all 7 keys present and non-null |
| Invalid ticker returns structured error | DATA-02 | Live behavior required | `curl "http://localhost:3000/api/stock-data?ticker=FAKEXXXX"` — expect `{ error: "..." }` with 404, no stack trace |
| Market-closed zero price flagged | DATA-03 | Depends on market hours | On a weekend: check `marketClosed: true` when `quote.c === 0`; metric fields are `null` not `0` when absent |
| No caching | DATA-04 | Runtime behavior | Two curls 30s apart during market hours — `fetchedAt` timestamps differ; `next build` shows `λ` not `○` for both routes |
| API keys not in bundle | SETUP-02 | Build artifact check | `npm run build && grep -r "FINNHUB\|ANTHROPIC" .next/static/` — zero results |
| AI stub returns correct shape | DATA-05 | Contract verification | `curl -X POST http://localhost:3000/api/ai-analysis -H "Content-Type: application/json" -d '{"stockData":{"ticker":"AAPL"}}'` — expect `{ bullCase: [], bearCase: [], verdict: "", newsSummaries: [] }` |

---

## Phase Gate Checklist

Before marking Phase 1 complete:

- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npm run build` completes with zero errors
- [ ] Both `/api/stock-data` and `/api/ai-analysis` show as `λ` (dynamic) in build output
- [ ] `curl .../api/stock-data?ticker=AAPL` returns all 7 data keys
- [ ] `curl .../api/stock-data?ticker=FAKEXXXX` returns 404 with structured error (no stack trace)
- [ ] `grep -r "FINNHUB\|ANTHROPIC" .next/static/` returns zero results
- [ ] AI stub POST returns correct JSON shape
