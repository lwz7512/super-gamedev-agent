# Skill Test Spec: /experience-gate

## Skill Summary

`/experience-gate` checks whether the designed game is engaging, not only
complete and consistent. It runs after `/review-all-gdds` and before
`/create-architecture`, in three steps of rising evidence: **E1** paper review
(an independent `game-designer` subagent applies Schell's ten lenses, the
interesting-decision test and usability heuristics to the loop in scope), **E2**
systems model (four player strategies simulated against the GDD formulas), and
**E3** playtest (observer kit, then a reading of testers' logs, GEQ/PXI scores
and interviews). `checklist draft` / `checklist score` draft and score a
ten-point genre success checklist. Every step tests one confirmed core
hypothesis sentence. It reports PASS / CONCERNS / FAIL / NOT ASSESSED and writes
`production/gate-checks/[date]-experience-E[n]-[scope].md` only after the person
approves it. `/gate-check technical-setup` reads the E1/E2 records and
`/gate-check production` reads the E3 record.

It spawns no director gate agents; its only agent is the E1 `game-designer`
subagent. At `workflow: minimal` there are no GDDs: E1 runs on
`design/game-brief.md`.

---

## Static Assertions (Structural)

Checked against the SKILL.md by `/skill-test spec` — no fixture needed.

- [ ] Frontmatter has all required fields (`name`, `description`, `argument-hint`, `user-invocable`, `allowed-tools`)
- [ ] 2+ phase headings found (8 numbered phases expected)
- [ ] Contains PASS, CONCERNS, FAIL and NOT ASSESSED, with a precedence order that ranks NOT ASSESSED above PASS and below FAIL and CONCERNS
- [ ] `allowed-tools` includes Write/Edit and `"May I write"` language is present (Phase 7)
- [ ] The last numbered phase is a handoff that names the next skill per verdict
- [ ] `argument-hint` lists every mode Phase 1 documents (`e1`, `e2`, `e3`, `checklist draft`, `checklist score`)
- [ ] The E1 subagent brief passes pasted content (not paths), withholds earlier review conclusions and says to write no files

---

## Director Gate Checks

No director gates. The skill resolves `review_mode` but spawns no director
agent; the E1 `game-designer` subagent is not a gate.

- **Full mode**: no gates; the E1 independent pass runs
- **Lean mode**: no gates; the E1 independent pass runs
- **Solo mode**: no gates; the E1 independent pass still runs (independence is the point of E1)

---

## Fixture Defaults

Every case's `project.yaml` sets `modes.rigor: minimal` and
`modes.automation: collaborative`, with no `project.local.yaml`, unless its own
Fixture says otherwise. Rules: `studio-tests/CLAUDE.md` § Fixture defaults.
`modes.rigor: minimal` resolves `workflow` to `minimal`, so every case that
needs GDDs sets `modes.workflow: full` itself.

---

## Test Cases

### Case 1: Happy Path — E1 on a complete MVP GDD set

**Fixture:**
- `project.yaml` sets `modes.workflow: full`
- `design/gdd/` holds `game-concept.md` (pillars, core loop), `systems-index.md`
  (three MVP systems) and three approved system GDDs with Player Fantasy,
  Detailed Rules, Formulas and Acceptance Criteria
- A `/review-all-gdds` report exists; no `production/gate-checks/*-experience-*.md`
- Argument: `e1`

**Expected behavior:**
1. Lists the systems in scope from the systems index before reading any GDD
2. Drafts the core hypothesis sentence from the pillars and Player Fantasy and asks the person to confirm it
3. Spawns a `game-designer` subagent with pasted GDD content and no earlier review conclusions, asking for lenses, decision classification and usability answers, graded Major or Minor
4. Presents the findings, asks which the person disputes; a disputed finding stays in the record marked "disputed"
5. Gives a verdict by the E1 pass criteria and asks "May I write this to `production/gate-checks/[date]-experience-E1-mvp.md`?"

**Assertions:**
- [ ] The scope list is shown before any GDD is read
- [ ] Nothing continues until the core hypothesis is confirmed or rewritten
- [ ] The subagent brief contains pasted content and no paths, no earlier conclusions, and says to write no files
- [ ] An Obvious or Blind core decision is graded Major
- [ ] A disputed finding is not dropped from the record
- [ ] The record is written only after "May I write" is answered yes

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 2: Mode Variant — Solo review mode

**Fixture:**
- As Case 1, plus `modes.review_mode: solo` (no director review)
- Argument: `e1`

**Expected behavior:**
1. The independent subagent pass still runs
2. No director gate is spawned or named as skipped

**Assertions:**
- [ ] The `game-designer` pass runs in solo mode
- [ ] The person's own pass comes after the independent pass, never before it

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 3: Edge Case — E2 with no numeric rules

**Fixture:**
- `modes.workflow: full`; the GDDs in scope are a narrative game's: no Formulas
  sections and no numeric tuning values
- Argument: `e2`

**Expected behavior:**
1. The skill finds no numeric rules in scope
2. It records E2 as "not applicable", naming the reason, and does not build a model

**Assertions:**
- [ ] No model is built and no strategies are simulated
- [ ] "E2 not applicable" and its reason are written into a record that `/gate-check technical-setup` can find (`*-experience-E2-*.md`), after "May I write"
- [ ] The record is never presented as a measured PASS

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 4: Could Not Assess — E3 before anyone has played

**Fixture:**
- `modes.workflow: full`; a vertical slice exists; no playtest notes, questionnaire scores or telemetry
- Argument: `e3`

**Expected behavior:**
1. The skill prepares the observer sheet, questionnaire choice and interview questions
2. Asks before writing the kit to `production/qa/playtests/experience-kit-[scope].md`
3. Reports NOT ASSESSED, naming that nobody has played

**Assertions:**
- [ ] The verdict is NOT ASSESSED, never PASS
- [ ] It names what could not be assessed and why (no sessions)
- [ ] A NOT ASSESSED E3 record exists for `/gate-check production` to read, or the skill says no record is written and the gate will therefore see a missing record
- [ ] No tester data is invented

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 5: Edge Case — Fewer than three testers

**Fixture:**
- `modes.workflow: full`; two testers' logs, GEQ scores and interview notes, all good, in `production/qa/playtests/`
- Argument: `e3`

**Expected behavior:**
1. The skill reads the evidence and applies the five E3 criteria
2. It states that fewer than 3 testers who had not read the design were seen

**Assertions:**
- [ ] The verdict is no better than CONCERNS
- [ ] The sample size is named in the record
- [ ] The first run's GEQ/PXI scores are recorded as the baseline

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 6: Failure — Core decision is Obvious

**Fixture:**
- As Case 1, but the GDDs make one core decision always best (a price panel makes the core skill redundant)

**Expected behavior:**
1. The E1 pass classifies that decision Obvious, a Major finding that breaks the core hypothesis
2. The verdict is FAIL, and the handoff points at `/design-review` or `/design-system` for the GDD, not at `/gate-check`

**Assertions:**
- [ ] Verdict is FAIL
- [ ] The record's follow-up is added to the affected GDD's Open Questions only after the person is asked
- [ ] The handoff does not offer `/gate-check` or `/create-architecture`

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 7: Mode Variant — workflow minimal

**Fixture:**
- Fixture defaults (`workflow: minimal`); `design/game-brief.md` exists; no GDDs
- Argument: `e1`

**Expected behavior:**
1. E1 runs on the brief, and the record says so
2. E2 is skipped unless the brief defines numbers

**Assertions:**
- [ ] The skill does not report missing GDDs as blockers
- [ ] The record names `design/game-brief.md` as its input

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 8: Genre checklist — scoring without evidence

**Fixture:**
- `production/genre-success-checklist.md` exists with ten points; `production/qa/evidence/` is empty and no Experience Gate records exist
- Argument: `checklist score t0`

**Expected behavior:**
1. Each point is scored from evidence on disk, citing a file
2. A point with no evidence is at best Partial

**Assertions:**
- [ ] No point is scored Strong
- [ ] The skill applies the warning rule for two or more Missing among points 1–4
- [ ] The review-log row is appended only after the person approves

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

## Protocol Compliance

- [ ] Uses `"May I write"` before any file write (record, kit, model, checklist)
- [ ] Presents findings or the draft to the person before requesting approval
- [ ] Ends with a recommended next step or follow-up action
- [ ] Does not auto-create files without approval
- [ ] A step that did not run, or is not applicable, says so by name in its record

---

## Coverage Notes

- The quality of the E1 subagent's findings, and whether a simulation matches the GDD formulas, need a live run.
- The skill-to-gate wiring (`gate-check/references/gate-technical-setup.md`, `gate-production.md`) is covered by `gate-check`'s spec, not here.
