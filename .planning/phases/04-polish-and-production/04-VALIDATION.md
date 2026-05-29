---
phase: 4
slug: polish-and-production
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-29
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.7 (already installed) |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test && npm run build` |
| **Estimated runtime** | ~5s (tests) + ~60s (build) |

---

## Sampling Rate

- **After every task commit:** `npm test`
- **After every plan wave:** `npm test && npm run build`
- **Before `/gsd:verify-work`:** Full suite green + `next build` zero errors
- **Max feedback latency:** ~5 seconds (test run)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 4-01-01 | 01 | 0 | UX-06, range-math | unit | `npm test` | ❌ W0 | ⬜ pending |
| 4-01-02 | 01 | 1 | UX-01, UX-02 | build + manual | `npm run build` | n/a | ⬜ pending |
| 4-02-01 | 02 | 2 | UX-03, UX-04 | build + manual | `npm run build` | n/a | ⬜ pending |
| 4-02-02 | 02 | 2 | UX-06 | unit + manual | `npm test` | ❌ W0 | ⬜ pending |
| 4-03-01 | 03 | 3 | UX-05 | build + manual | `npm run build` | n/a | ⬜ pending |
| 4-03-02 | 03 | 3 | UX-07 | build smoke | `npm run build` | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/price-range-bar.test.ts` — unit tests for `computeRangePosition`: clamping to [0,100], zero-division guard (high === low), pct-from-low, pct-from-high; market-closed price display logic
- [ ] No framework install needed — vitest already configured

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Section fade-in animation on fresh load | UX-01 | CSS animation requires browser render | Load `/dashboard/NVDA`, watch sections fade in sequentially |
| Skeleton pulse during Suspense | UX-02 | Requires browser render + network throttle | Open DevTools, throttle to Slow 3G, load `/dashboard/NVDA` |
| Invalid ticker shows friendly message | UX-03 | Requires browser navigation | Navigate to `/dashboard/ZZZZZ` |
| Claude error leaves dashboard visible | UX-04 | Requires API failure simulation | Kill Claude API key, load dashboard, verify AI section fails gracefully |
| Mobile single-column layout | UX-05 | Requires 375px viewport | DevTools device mode, set to 375px, load `/dashboard/NVDA` |
| Market-closed badge visible | UX-06 | Requires market-closed condition | Test with mock/unit test; manual verify during off-hours |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
