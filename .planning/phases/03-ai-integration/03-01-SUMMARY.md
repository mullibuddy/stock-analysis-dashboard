---
phase: 03-ai-integration
plan: 01
subsystem: api
tags: [vitest, anthropic, claude, streaming, testing, parse-ai]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: anthropic.ts singleton, StockPayload type, AIAnalysis type, /api/ai-analysis stub route
provides:
  - Testable parse-ai.ts module with readStreamToString and stripFencesAndParse exports
  - Streaming /api/ai-analysis route returning ReadableStream from Claude
  - vitest infrastructure with vmThreads pool and src/ include pattern
affects: [03-02, 03-03, useAIAnalysis hook, AIAnalysis client components]

# Tech tracking
tech-stack:
  added: [vitest v4.1.7, @vitest/ui v4.1.7]
  patterns: [TDD red-green for pure utility modules, streaming response without Content-Type, fence-stripping JSON parser]

key-files:
  created:
    - src/lib/parse-ai.ts
    - src/__tests__/parse-ai.test.ts
    - vitest.config.ts
  modified:
    - src/app/api/ai-analysis/route.ts
    - package.json
    - package-lock.json

key-decisions:
  - "vitest pool set to vmThreads — default forks pool times out on macOS paths containing spaces"
  - "vitest include pattern restricted to src/**/*.test.ts — sibling cold-outreach-personalizer has its own test suite that bleeds into root vitest scan"
  - "buildUserPrompt excludes candles data — FinnhubCandles arrays are 100KB+, exceeding Claude token budget and prompt limits"
  - "No Content-Type header on streaming response — Next.js/Anthropic SDK handles SSE framing automatically"
  - "stripFencesAndParse validates bullCase, bearCase (array length >= 1), and verdict presence — throws descriptive Errors not returns null"

patterns-established:
  - "Pure utility pattern: parse-ai.ts has zero React/Next.js imports — testable in Node environment"
  - "fence-strip regex: raw.replace(/^```(?:json)?\\s*/m, '').replace(/\\s*```\\s*$/m, '').trim()"
  - "Stream pattern: anthropic.messages.stream({...}).toReadableStream() — not await stream.finalText()"

requirements-completed: [AI-01, AI-02, AI-03, AI-04, AI-05]

# Metrics
duration: 22min
completed: 2026-05-29
---

# Phase 3 Plan 01: AI Infrastructure Summary

**vitest installed, parse-ai.ts pure parser with 7 passing tests, and streaming /api/ai-analysis route replacing Phase 1 stub**

## Performance

- **Duration:** 22 min
- **Started:** 2026-05-29T00:17:32Z
- **Completed:** 2026-05-29T00:40:17Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Installed vitest v4.1.7 with `npm test` working cleanly (7/7 parse-ai tests pass, exit 0)
- Created `src/lib/parse-ai.ts` exporting `readStreamToString` and `stripFencesAndParse` as pure functions with no React/Next.js deps
- Replaced Phase 1 placeholder `/api/ai-analysis` route with real streaming Claude call using `model: 'claude-sonnet-4-6'` and `max_tokens: 2048`
- Route returns `stream.toReadableStream()` — not buffered JSON — enabling token-by-token streaming to client
- All TypeScript compiles cleanly (next build exit 0)

## Task Commits

Each task was committed atomically:

1. **Task 1: Install vitest and create parse-ai module with tests** - `737817f` (feat)
2. **Task 2: Replace stub route with streaming Claude call** - `b5dc779` (feat)

_Note: Task 1 was TDD — tests written before implementation, verified RED then GREEN_

## Files Created/Modified
- `src/lib/parse-ai.ts` — Pure readStreamToString + stripFencesAndParse with shape validation and descriptive errors
- `src/__tests__/parse-ai.test.ts` — 7 unit tests: clean JSON, fenced JSON (```json), plain fences (```), malformed, missing bullCase, missing verdict, ReadableStream reading
- `vitest.config.ts` — vmThreads pool (workaround for macOS path-with-spaces bug), node env, src/ include pattern
- `src/app/api/ai-analysis/route.ts` — Full streaming Claude route with SYSTEM_PROMPT, buildUserPrompt(), and stream.toReadableStream()
- `package.json` — Added `"test": "vitest run"` script
- `package-lock.json` — vitest + @vitest/ui install lock

## Decisions Made
- **vmThreads pool:** Default `forks` pool in vitest 4.x times out (108s then error) when the project path contains spaces. Configuring `pool: 'vmThreads'` runs tests in-process and resolves the issue immediately.
- **Include pattern `src/**/*.test.ts`:** Without this, vitest scans from the project root and picks up `cold-outreach-personalizer/tests/` — a sibling project that has its own dependencies not installed in this package. Include pattern limits scan to the dashboard's own src/ directory.
- **No candles in prompt:** `FinnhubCandles` arrays hold 365 days of OHLCV data — easily 100KB+. Including them would blow Claude's context or at minimum waste tokens. `buildUserPrompt` only uses ticker, quote, metrics, news, and profile name.
- **No Content-Type on streaming response:** Setting `Content-Type: text/event-stream` is unnecessary — the Anthropic SDK's `toReadableStream()` produces raw SSE bytes and Next.js routes the response correctly without an explicit header.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] vitest forks pool times out on macOS paths with spaces**
- **Found during:** Task 1 (vitest setup and test run)
- **Issue:** Default vitest pool is `forks` (child_process.fork). macOS path escaping issue causes the worker to timeout after 108s — `[vitest-pool-runner]: Timeout waiting for worker to respond`
- **Fix:** Added `pool: 'vmThreads'` to vitest.config.ts — runs tests in V8 vm threads (in-process) rather than spawning child processes
- **Files modified:** vitest.config.ts
- **Verification:** `npm test` exits 0, 7 tests pass in 225ms
- **Committed in:** `737817f` (Task 1 commit)

**2. [Rule 3 - Blocking] vitest scanning sibling project tests**
- **Found during:** Task 1 (npm test run after fix 1)
- **Issue:** Without include pattern, vitest scans from project root and finds `cold-outreach-personalizer/tests/` — a sibling Next.js project with uninstalled deps (msw, upstash), causing 9 suite failures
- **Fix:** Added `include: ['src/**/*.test.ts', 'src/**/*.spec.ts']` to vitest.config.ts
- **Files modified:** vitest.config.ts
- **Verification:** `npm test` only runs src/__tests__/parse-ai.test.ts — 1 test file, 7 tests, exit 0
- **Committed in:** `737817f` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 3 - blocking)
**Impact on plan:** Both fixes necessary to make vitest run at all in this environment. No scope creep — vitest.config.ts is a planned artifact; only the two config properties are additions.

## Issues Encountered
- Background Bash commands (run_in_background=true) produced empty output files in this session. Worked around by killing stale processes and using direct synchronous command execution. All verifications confirmed correct.

## User Setup Required
None - no external service configuration required. ANTHROPIC_API_KEY is already in `.env.local` from Phase 1 setup.

## Next Phase Readiness
- `parse-ai.ts` exports are ready for the `useAIAnalysis` hook (Plan 03-02)
- `/api/ai-analysis` streaming endpoint is live and ready for client consumption
- `npm test` passes — test infrastructure is in place for any additional unit tests in Plans 03-02 and 03-03
- No blockers

---
*Phase: 03-ai-integration*
*Completed: 2026-05-29*
