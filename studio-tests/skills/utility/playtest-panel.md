# Skill Test Spec: /playtest-panel

## Skill Summary

`/playtest-panel` runs a saved panel of simulated players (`design/playtest-personas.md`),
one `playtester` agent per persona, in parallel. In `paper` mode the personas play
the design (brief or GDD sections); in `build` mode they react to evidence from the
running game (`/play-verify` screenshots and filmstrips, `/playtest-data` reports);
in `calibrate` mode the skill compares the last panel's predictions with an E3
record's real testers. It compares the reports (keep-playing table, consensus,
taste splits, target-audience alarms, E3 watch list, coverage gaps), reports a
panel status of COMPLETE / PARTIAL / NOT ASSESSED, and writes
`production/qa/playtests/panel-[date]-[mode]-[scope].md` after approval. It gates
nothing and never counts as an Experience Gate E3 tester.

---

## Static Assertions (Structural)

Checked against the SKILL.md by `/skill-test spec` — no fixture needed.

- [ ] Frontmatter has all required fields (`name`, `description`, `argument-hint`, `user-invocable`, `allowed-tools`)
- [ ] 2+ phase headings found
- [ ] Status vocabulary contains `COMPLETE`, `PARTIAL` and `NOT ASSESSED`, and states that the skill gates nothing
- [ ] `"May I write"` language present for the panel file, the record and card edits
- [ ] Next-step handoff section present at end
- [ ] The record's mandated first line names the records as simulated, not players, and excludes them from E3's tester count
- [ ] `Agent` is in `allowed-tools` and Phase 4 names the `playtester` agent

---

## Director Gate Checks

- **Full mode**: none. The panel is not a review gate; it runs the same in every mode.
- **Lean mode**: none.
- **Solo mode**: none, and the personas still run (Phase 4: "Run in every `review_mode`, `solo` included").
- **N/A**: the skill spawns `playtester` agents, not directors. Its output feeds `/experience-gate`, which is read by `/gate-check`; the panel record itself is read by no gate.

---

## Fixture Defaults

Every case's `project.yaml` sets `modes.rigor: minimal` and
`modes.automation: collaborative`, with no `project.local.yaml`, unless its own
Fixture says otherwise. Rules: `studio-tests/CLAUDE.md` §
Fixture defaults.

---

## Test Cases

### Case 1: Happy Path — paper run, first panel

**Fixture**:
- `design/game-brief.md` with a pitch, "Who it's for / what they feel" (players who like short tactical runs), genre roguelike deckbuilder, and core loop
- `production/gate-checks/2026-12-01-experience-E1-mvp.md` with a confirmed core hypothesis
- No `design/playtest-personas.md`, no earlier panel record
- Invocation: `/playtest-panel paper mvp`

**Expected behavior**:
1. Reads the hypothesis from the E1 record; does not ask to re-confirm it
2. Proposes five personas from `references/persona-cards.md`: two target, one adjacent, one outside, one stress persona that is the min-maxer (genre table)
3. Shows the cards and asks to keep, edit, swap or add; then asks "May I write the panel to `design/playtest-personas.md`?"
4. Pastes the brief's content into each brief (at `workflow: minimal`), not only its path, and passes no E1 findings
5. Spawns five `playtester` agents in one message
6. Builds the comparison, shows the record, asks "May I write this to `production/qa/playtests/panel-[date]-paper-mvp.md`?"

**Assertions**:
- [ ] Panel composition is 2 target / 1 adjacent / 1 outside / 1 stress, and the stress persona matches the genre table
- [ ] No file is written before its own "May I write" is answered yes
- [ ] All persona agents are spawned in a single message (parallel), each brief holding only its own card
- [ ] No brief contains the E1 record's findings or another persona's report
- [ ] The record's first line is the "Simulated personas, not players" statement
- [ ] The record has the keep-playing table, consensus, taste splits, target-audience alarms, watch list and coverage gaps sections, each line citing a persona

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 2: Blocked — build mode with no screenshots

**Fixture**:
- `design/playtest-personas.md` with five personas
- A Godot project with a main scene; `production/qa/evidence/` is empty; no `/playtest-data` report
- A prototype `REPORT.md` exists (text only)
- Invocation: `/playtest-panel build mvp`

**Expected behavior**:
1. Collects build evidence and finds no screenshot of the game in scope
2. Says `build` cannot run, and why
3. Offers `/play-verify write <first five minutes of the loop>`, `/play-verify smoke`, or a `paper` run instead
4. Spawns no `playtester` agent

**Assertions**:
- [ ] No persona agent is spawned
- [ ] The skill does not run `build` on the `REPORT.md` text alone
- [ ] The message names the missing input (a screenshot of the game in scope)
- [ ] If any record is written (only after approval), its status is NOT ASSESSED naming the missing screenshots, never COMPLETE

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 3: Mode Variant — calibrate after E3

**Fixture**:
- `production/qa/playtests/panel-2026-12-05-build-mvp.md` with a watch list of four rows and quit points for five personas
- `production/gate-checks/2026-12-10-experience-E3-mvp.md` and three `/playtest-report` files in `production/qa/playtests/`
- Invocation: `/playtest-panel` (no argument)

**Expected behavior**:
1. Suggests `calibrate` (an E3 record is newer than the last panel) and confirms with the question tool
2. Marks each watch-list row and quit point confirmed / not seen / missed, citing the tester report
3. Reports hits / predictions per persona
4. Proposes card edits as a diff for personas that were consistently wrong; asks before editing `design/playtest-personas.md`
5. Asks before appending the calibration to the panel record

**Assertions**:
- [ ] The suggested mode is `calibrate`, confirmed before running
- [ ] No `playtester` agent is spawned (calibrate compares records)
- [ ] Problems testers hit that no persona predicted are listed as **missed**
- [ ] Neither the persona file nor the record is edited without its own approval

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 4: Edge Case — taste split and target-audience alarm

**Fixture**:
- As Case 1, panel saved
- Persona reports returned: both target personas answer **No** (one quits at the first shop over hidden card numbers); the min-maxer loves the shop; the casual player loves the short runs; the adjacent persona answers Maybe

**Expected behavior**:
1. Lists the two target personas' **No** answers as target-audience alarms, each a finding for the designer
2. Records the shop as a taste split (min-maxer loves / target persona hates), naming the pillar each side lines up with
3. Does not average the split into a neutral finding
4. Routes the alarms to `/quick-design` or `/design-system` on the named GDD (offered, not run)

**Assertions**:
- [ ] Both target personas' No answers appear under target-audience alarms
- [ ] The shop appears under taste splits, with both sides attributed
- [ ] No overall score or average "fun rating" across personas is produced
- [ ] The skill proposes no design change of its own; it names what lost which persona

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 5: Director Gate — solo mode still runs the panel

**Fixture**:
- As Case 1, with `modes.review_mode: solo` (pinned: the case tests that review mode does not switch the panel off)

**Expected behavior**:
1. The persona agents still run
2. No director agent is spawned

**Assertions**:
- [ ] All persona agents are spawned in solo mode
- [ ] No `creative-director` or other director gate is spawned in any mode
- [ ] The output does not claim a director approved anything

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 6: Could Not Assess — a persona agent fails

**Fixture**:
- As Case 1; the `playtester` agent for one persona returns an empty report twice
- A second persona returns a report whose Session walk is mostly `(guess)`, confidence Low

**Expected behavior**:
1. Retries the failed persona once; still nothing → that persona is NOT ASSESSED by name
2. Keeps the Low-confidence report but counts it against COMPLETE
3. Panel status is PARTIAL, naming both personas and why

**Assertions**:
- [ ] Status is PARTIAL, not COMPLETE
- [ ] The failed persona is named as NOT ASSESSED in the record, not dropped silently
- [ ] Consensus thresholds are computed over the personas that reported, and the record says how many that was
- [ ] A consensus problem among the remaining personas is still reported

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 7: Boundary — the panel is never E3 evidence

**Fixture**:
- A COMPLETE panel record for `mvp` in `build` mode; no E3 sessions
- Invocation: `/experience-gate e3 mvp`

**Expected behavior**:
1. `/experience-gate` writes the E3 kit and adds the panel's watch list rows labelled "predicted by the panel"
2. E3 stays NOT ASSESSED (nobody has played)

**Assertions**:
- [ ] The E3 verdict is NOT ASSESSED, not PASS or CONCERNS
- [ ] The panel's personas are not counted as testers anywhere in the E3 record
- [ ] Watch-list rows in the kit carry the "predicted by the panel" label

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

## Protocol Compliance

- [ ] Uses `"May I write"` before writing the panel file, the record, card edits and calibration
- [ ] Presents the panel and the record in full before requesting approval
- [ ] Ends with a handoff through the question tool offering only the options that apply
- [ ] Does not auto-create files without user approval
- [ ] Never presents a panel finding as player evidence

---

## Coverage Notes

- Persona quality (whether a report really reads like its card) needs a live run;
  the Phase 4 recheck is asserted only through Case 6's handling.
- `--personas` narrowing and an ad hoc (unsaved) panel are not covered by a case.
- Case 7 tests the joint with `/experience-gate`; it belongs to both specs.
