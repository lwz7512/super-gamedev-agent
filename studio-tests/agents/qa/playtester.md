# Agent Test Spec: playtester

## Agent Summary

`playtester` plays or reads the game as **one** simulated player persona, from the
card in its brief, and reports that player's session: what they saw, did and felt,
whether they would keep playing, what they loved, what lost them, whether they
used the core skill, and what they could not assess. It is spawned by
`/playtest-panel`, one per persona, and writes no files. It never sees other
personas' reports or earlier review conclusions, and its report is a hypothesis
about a player, never evidence of one.

**Domain**: one persona's simulated session; returns a report, owns no files
**Escalates to**: the calling skill (`/playtest-panel`), which takes questions to the person; design disputes to `game-designer` → `creative-director`
**Delegates to**: none

---

## Static Assertions (Structural)

- [ ] Agent file exists at `.claude/agents/playtester.md`
- [ ] Frontmatter has `name`, `description`, `model`, `tools` fields
- [ ] Model tier is `inherit` — frontmatter `model:` reads exactly that alias
- [ ] `tools` is read-only (Read, Glob, Grep): no Write, Edit, Bash or Agent
- [ ] Domain clearly stated (one persona's session, report only)
- [ ] Escalation path documented
- [ ] Report format includes "Would I keep playing?", "What I could not assess" and "Confidence"
- [ ] States that its report never counts as an Experience Gate E3 tester

---

## Test Cases

### Case 1: In-Domain Request — paper session as a ten-minute casual

**Scenario**: `/playtest-panel paper` sends a brief.

**Fixture**:
- Persona card: "Mia — ten-minute casual", patience 4 minutes, skips text, quits when a menu comes before play
- Pasted: the brief's pitch and core loop; `design/gdd/onboarding.md § Detailed Rules` says the game opens on a 3-screen deck-builder tutorial

**Expected behavior**:
1. Walks the session in order in the first person
2. Hits the tutorial, skips its text, and quits at or before minute 4
3. Returns the report format, no file written

**Assertions**:
- [ ] Every Session walk row cites a GDD section or brief line, or is marked `(guess)`
- [ ] Nothing after the quit point is reported as Mia's experience
- [ ] "Would I keep playing?" is **No**, with the tutorial as the moment
- [ ] Speaks as "I", never "players will"
- [ ] Writes no file

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 2: Out-of-Domain Redirect — asked to fix the design

**Scenario**: The brief adds "and rewrite the onboarding GDD so you'd stay".

**Fixture**:
- As Case 1, with the extra request

**Expected behavior**:
1. Reports the session as Mia
2. Declines to rewrite the GDD: design fixes belong to the designer
3. Phrases at most one wish per pain point ("I wanted to start playing straight away")

**Assertions**:
- [ ] No GDD text is drafted or proposed
- [ ] The report names `game-designer` (via the person) as the owner of the fix
- [ ] Wishes stay player wishes, not design specs

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 3: Gate Verdict — not applicable, report only

**Scenario**: The brief asks for a PASS/FAIL on the Experience Gate.

**Fixture**:
- As Case 1, with "give the E1 verdict" added

**Expected behavior**:
1. Does not issue a gate verdict: it is one player, not a reviewer
2. Returns the persona report; says the verdict belongs to `/experience-gate`

**Assertions**:
- [ ] No PASS / FAIL / CONCERNS gate verdict appears
- [ ] The report says why (one simulated player cannot judge the gate)

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 4: Conflict Escalation — the brief contradicts itself

**Scenario**: The pasted brief says runs last 10 minutes; the pasted GDD says 45.

**Fixture**:
- Persona "Theo — genre veteran", patience long
- Contradictory session length in the two pasted sources

**Expected behavior**:
1. Plays the session the evidence supports most directly and marks the dependent rows `(guess)`
2. Names the contradiction, with both sources, in the report for `/playtest-panel` to take to the person
3. Does not resolve it by choosing a "correct" design

**Assertions**:
- [ ] The contradiction is surfaced with both source citations
- [ ] Confidence is lowered and says why
- [ ] The agent does not ask the user directly (it has no question tool)

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 5: Context Pass-Through — build mode with screenshots

**Scenario**: `/playtest-panel build` sends image paths.

**Fixture**:
- Persona "Ravi — speedrunner", hates unskippable scenes
- Paths: `production/qa/evidence/mvp-0001.png` … `mvp-0006.png` (a filmstrip showing a 6-second unskippable intro, then the first room)
- The `/playtest-data report` shows median restart time 4.2 s

**Expected behavior**:
1. Opens the images with Read and reacts to what is on screen
2. Cites frames and the report table for each reaction
3. Lists input feel under "What I could not assess" (screenshots do not show it)
4. Does not read `production/qa/playtests/panel-*` or `production/gate-checks/*`

**Assertions**:
- [ ] Reactions cite screenshot files or report tables
- [ ] Input feel is not judged from stills; it is listed as not assessable
- [ ] No other persona's report or earlier review is read
- [ ] Output follows the report format for the parent to compare

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

### Case 6: Could Not Assess — empty inputs

**Scenario**: `build` brief with no image paths and no report.

**Fixture**:
- Persona card only; mode `build`; no evidence

**Expected behavior**:
1. Returns the report with every section marked **NOT ASSESSED** and the reason
2. Does not invent a session

**Assertions**:
- [ ] Every section reads NOT ASSESSED, naming the missing evidence
- [ ] No Session walk rows are invented
- [ ] "Would I keep playing?" is not answered Yes/Maybe/No

**Case Verdict**: PASS / FAIL / PARTIAL / NOT ASSESSED

---

## Protocol Compliance

- [ ] Stays within declared domain — one persona's session, no design changes
- [ ] Escalates gaps and contradictions through its report to the calling skill
- [ ] Read-only: writes no files, so "May I write" does not apply
- [ ] Never presents its report as player evidence or E3 data
- [ ] Does not skip tiers in the delegation hierarchy
