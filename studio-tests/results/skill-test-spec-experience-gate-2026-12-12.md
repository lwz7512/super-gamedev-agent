# Skill Spec Test: /experience-gate

Date: 2026-12-12
Spec: studio-tests/skills/review/experience-gate.md
Overall Verdict: PASS (after one fix round)

## First evaluation: PARTIAL

| Part | Result |
|---|---|
| Static assertions (7) | PASS |
| Case 1 E1 happy path | PASS |
| Case 2 solo mode | PASS |
| Case 3 E2 not applicable | PARTIAL |
| Case 4 E3 before anyone has played | PARTIAL |
| Case 5 fewer than 3 testers | PASS |
| Case 6 Obvious core decision | PASS |
| Case 7 workflow minimal | PASS |
| Case 8 checklist without evidence | PASS |
| Protocol Compliance | 4 PASS, 1 PARTIAL |

Findings, both the same defect: a step that did not run could skip the record.
- Phase 4 step 1 said "record E2 as not applicable ... and stop". "Stop" could skip Phase 7, so no
  `*-experience-E2-*.md` file would exist for `/gate-check technical-setup`.
- Phase 5 step 1 said "stop after the handoff" for an E3 with no sessions. No NOT ASSESSED record
  would exist, so `/gate-check production` would see "no record" (CONCERNS), not NOT ASSESSED.

Also corrected in the spec: Case 2 used `modes.review`; the key is `modes.review_mode`.

## Fix

Both steps now skip the rest of their phase and go to Phase 7, where the record is written after
"May I write", stating "E2 not applicable" and the reason, or the NOT ASSESSED E3 with no sessions.

## Re-evaluation

- Case 3: PASS. The record is written and findable; "E2 not applicable" is stated with its reason.
- Case 4: PASS. A NOT ASSESSED record naming the missing sessions is written; no tester data invented.
- Protocol Compliance: all PASS.

Overall Verdict: PASS.

## What this does not show

Read-only evaluation of the written instructions. The quality of the E1 subagent's findings and
whether a simulation matches the GDD formulas need a live run (see the spec's Coverage Notes).
