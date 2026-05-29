---
phase: 3
slug: ai-integration
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-28
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None detected — Wave 0 installs vitest |
| **Config file** | None — Wave 0 installs |
| **Quick run command** | `npx next build 2>&1 \| tail -20` |
| **Full suite command** | `npx vitest run` + Manual: load `/dashboard/AAPL` in browser |
| **Estimated runtime** | ~30 seconds (build) + manual verification |

---

## Sampling Rate

- **After every task commit:** Run `npx next build 2>&1 | tail -20`
- **After every plan wave:** Run `npx vitest run` + load `/dashboard/NVDA` manually
- **Before `/gsd:verify-work`:** Full suite must be green + all 5 success criteria verified in browser
- **Max feedback latency:** ~30 seconds (build smoke)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 3-01-01 | 01 | 0 | AI-03, AI-04 | unit | `npx vitest run src/__tests__/parse-ai.test.ts` | ❌ W0 | ⬜ pending |
| 3-01-02 | 01 | 1 | AI-01, AI-02, AI-05 | build + manual smoke | `npx next build` | ❌ W0 | ⬜ pending |
| 3-02-01 | 02 | 0 | AIUX-02 | unit | `npx vitest run src/__tests__/ai-state-machine.test.ts` | ❌ W0 | ⬜ pending |
| 3-02-02 | 02 | 2 | AIUX-01, AIUX-03 | build + manual smoke | `npx next build` | ❌ W0 | ⬜ pending |
| 3-03-01 | 03 | 2 | AI-06, AI-07, AI-08, AI-09 | manual visual | Load `/dashboard/NVDA`, verify panels | manual-only | ⬜ pending |
| 3-03-02 | 03 | 2 | AIUX-01 | manual visual | Load `/dashboard/NVDA`, watch messages cycle | manual-only | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/parse-ai.ts` — extract `parseAIAnalysis` as a pure function (fence stripping + JSON.parse + fallback)
- [ ] `src/__tests__/parse-ai.test.ts` — unit tests: no fences, fenced, malformed, truncated input
- [ ] `src/__tests__/ai-state-machine.test.ts` — unit tests for state machine transitions (`idle | analyzing | streaming | complete | error`)
- [ ] `npm install -D vitest @vitest/ui` — test framework install

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Stream arrives token-by-token | AI-02 | Requires browser DevTools network inspection | Open `/dashboard/AAPL`, Network tab, inspect `/api/ai-analysis` response chunking |
| max_tokens: 2048 in route | AI-05 | Static code review | `grep max_tokens src/app/api/ai-analysis/route.ts` |
| Bull case 3 green sentences | AI-06 | Visual rendering check | Load `/dashboard/NVDA`, verify AI section bull panel |
| Bear case 3 red sentences | AI-07 | Visual rendering check | Load `/dashboard/NVDA`, verify AI section bear panel |
| Verdict paragraph renders | AI-08 | Visual rendering check | Load `/dashboard/NVDA`, verify verdict section |
| Disclaimer visible | AI-09 | Visual rendering check | Load `/dashboard/NVDA`, verify disclaimer text appears |
| Status messages animate during generation | AIUX-01 | Requires live streaming observation | Load `/dashboard/NVDA`, watch messages cycle while Claude generates |
| AI triggers after Finnhub resolves | AIUX-03 | Requires network timing observation | Load `/dashboard/NVDA`, confirm no Claude call before Finnhub data loads |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
