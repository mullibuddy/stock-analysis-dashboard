---
phase: 2
slug: dashboard-ui
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-21
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None — manual browser + TypeScript compiler |
| **Config file** | N/A |
| **Quick run command** | `npx tsc --noEmit` |
| **Full suite command** | `npx tsc --noEmit && npm run build` |
| **Estimated runtime** | ~30s (tsc) + ~2 min (build) + ~10 min (browser checks) |

---

## Sampling Rate

- **After every task commit:** `npx tsc --noEmit` — zero errors before moving on
- **After each plan:** `npm run dev` + browser smoke check for that plan's sections
- **Before `/gsd:verify-work`:** Full browser walkthrough of all 5 success criteria on `/dashboard/NVDA`

---

## Per-Task Verification Map

| Task | Plan | Wave | Requirement(s) | Test Type | Command / Action | Status |
|------|------|------|----------------|-----------|------------------|--------|
| Landing page | 02-01 | 1 | DASH-01 | Manual | Browser: submit "NVDA" → navigates to `/dashboard/NVDA` | ⬜ pending |
| Dashboard route | 02-01 | 1 | DASH-02, DASH-03, DASH-04 | Manual + Build | Browser: layout correct; `npx tsc --noEmit` | ⬜ pending |
| Hero bar | 02-02 | 2 | HERO-01–04 | Manual | Browser: NVDA hero shows logo, price, change (green/red), market cap | ⬜ pending |
| Price chart | 02-02 | 2 | CHART-01–08 | Manual + Build | Browser: placeholder shown (free tier); toggle renders; `grep "use client" src/components/dashboard/PriceChart.tsx` | ⬜ pending |
| Metrics grid | 02-03 | 3 | METR-01–03 | Manual | Browser: 8 cards, explanations, null→"—" | ⬜ pending |
| Analyst sentiment | 02-03 | 3 | SENT-01–04 | Manual | Browser: donut chart, colors, plain-English summary | ⬜ pending |
| Earnings snapshot | 02-04 | 4 | EARN-01–04 | Manual | Browser: 4 quarters, badges, graceful hide on no data | ⬜ pending |
| News feed | 02-04 | 4 | NEWS-01–05 | Manual | Browser: 5 articles, headline truncated, links open in new tab, AI placeholder text | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

These files must exist before implementation begins (they are stubs/empty shells created at the start of each plan):

- [ ] `src/app/dashboard/[ticker]/page.tsx` — dashboard route
- [ ] `src/app/dashboard/[ticker]/loading.tsx` — full-page skeleton
- [ ] `src/components/dashboard/HeroSection.tsx`
- [ ] `src/components/dashboard/PriceChart.tsx`
- [ ] `src/components/dashboard/MetricsGrid.tsx`
- [ ] `src/components/dashboard/AnalystSentiment.tsx`
- [ ] `src/components/dashboard/EarningsSnapshot.tsx`
- [ ] `src/components/dashboard/NewsFeed.tsx`

Existing file to replace:
- [ ] `src/app/page.tsx` — replace Next.js default scaffold with ticker input form

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Progressive section loading | DASH-04 | Requires browser network throttle | DevTools → Network → Slow 3G; observe sections stream in |
| Hero price color | HERO-03 | Requires live market data direction | Test with AAPL (usually positive) and a losing stock |
| Chart placeholder shown | CHART-01–07 | Free tier limitation | Confirm "unavailable" message renders, no crash, no empty div |
| Gradient fill under line | CHART-05 | Visual only | Will verify when/if candle data becomes available |
| Donut chart colors | SENT-02 | Visual only | Buy=green, Hold=yellow, Sell=red |
| Beat/Miss/Met badge colors | EARN-02 | Visual only | Green/red/gray per quarter |
| News links open new tab | NEWS-03 | Browser behavior | Click link; new tab opens |
| AI summary placeholder | NEWS-05 | Content check | Each news card shows placeholder (e.g. "AI analysis coming in Phase 3") |

---

## Phase Gate Checklist

Before marking Phase 2 complete:

- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npm run build` completes with zero errors
- [ ] `/dashboard/NVDA` loads with all sections rendered
- [ ] Hero bar shows live price, change (correct color), market cap
- [ ] Price chart shows placeholder (free tier) with toggle rendered
- [ ] All 8 metric cards visible with plain-English explanations; nulls show "—"
- [ ] Analyst sentiment donut renders with buy/hold/sell breakdown
- [ ] Earnings snapshot shows 4 quarters with badges
- [ ] News feed shows up to 5 articles with placeholder AI summary text
- [ ] Mobile layout: single column on 375px viewport, no horizontal scroll
- [ ] `"use client"` present in all Recharts component files
