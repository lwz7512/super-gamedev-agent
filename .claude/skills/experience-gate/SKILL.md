---
name: experience-gate
description: "Checks whether the designed game is engaging, not just complete: E1 paper review (Schell's lenses, interesting-decision test, usability heuristics), E2 systems model (simulated player strategies against the GDD formulas), E3 playtest (silent play, interest-curve log, GEQ/PXI, interview), and the genre success checklist. PASS/CONCERNS/FAIL/NOT ASSESSED. Use after /review-all-gdds and before architecture, when the first playable build exists, after a design pivot, or to draft or score the genre checklist at a milestone."
argument-hint: "[e1 | e2 | e3 | checklist draft | checklist score] [scope]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Agent, AskUserQuestion, Bash(bash "*/.claude/skills/experience-gate/../../hooks/yaml-helper.sh" resolve_config *), Bash(bash .claude/scripts/playtest.sh *), Bash(bash .claude/scripts/library.sh *), Bash(python3 tools/experience-model/*)
---

!`bash "${CLAUDE_SKILL_DIR}/../../hooks/yaml-helper.sh" resolve_config --keys review_mode,workflow,engine.name,project.stage`

# Experience Gate

The GDD reviews check that the design is complete and consistent. This skill
checks that it is **engaging**, in three steps of rising evidence (E1 paper →
E2 numbers → E3 players), and scores the game against its genre's ten success
points. Only E3 can confirm "not boring"; a later step never replaces an
earlier one.

Reference for every criterion, lens and source: `.claude/docs/experience-gate.md`.
Read the section for the step you run (Grep `^## ` and read that range).

## Phase 1: Parse Arguments and Scope

- **`e1 [scope]`**: Phase 3. **`e2 [scope]`**: Phase 4. **`e3 [scope]`**: Phase 5.
- **`checklist draft`** / **`checklist score [milestone]`**: Phase 6.
- **No argument**: read `production/gate-checks/*-experience-*.md` and suggest
  the next step: no E1 for the current scope → E1; E1 done and the GDDs have
  Formulas → E2; a playable build exists (`prototypes/*/REPORT.md`, a code root
  with a main scene) and no E3 → E3; no `production/genre-success-checklist.md`
  → `checklist draft`. Confirm with the question tool before running.

**Scope** is the loop under test, named in a few words (`mvp`, `t1-slice`,
`combat-pivot`). Blank → `mvp`. List the systems in scope from
`design/gdd/systems-index.md` (MVP tier, or the tier the scope names) and show
the list before reading any GDD.

At `workflow: minimal` there are no GDDs: run E1 on `design/game-brief.md`
instead (note it in the record), skip E2 unless the brief defines numbers, and
run E3 on the current build.

## Phase 2: The Core Hypothesis

Every step tests one sentence: *"The loop is fun because the player [core
skill], which [why it matters]."* Look for it in the newest
`production/gate-checks/*-experience-*.md`. If there is none, draft it from the
concept's pillars and the core GDD's Player Fantasy (read those sections only),
show it, and ask the person to confirm or rewrite it. Do not continue on an
unconfirmed hypothesis.

## Phase 3: E1 — Paper Review

1. **Independent pass first.** Spawn a `game-designer` subagent with the
   **pasted content** (not paths) of: the concept's pillars and core loop, the
   systems index rows in scope, and from each GDD in scope its Player Fantasy,
   Detailed Rules, Formulas and Acceptance Criteria; the HUD/interaction specs
   if `design/ux/` has them; any earlier pivot or playtest notes. Do **not**
   pass earlier review conclusions. Ask it to return E1.1 (all ten lenses,
   each answered with the GDD rule that answers it, or "not answered"), E1.2
   (every decision in one cycle, classified Interesting / Obvious / Blind,
   core decisions marked) and E1.3 (the three usability questions), with each
   finding graded Major or Minor. Tell it to return the findings in its
   report and write no files: the record is this skill's, written only after
   the person approves it (Phase 7). Run this pass in every `review_mode`,
   `solo` included: independence is the point of E1.
2. **The person's pass.** Present the subagent's findings, then ask the person
   which they dispute and what they would add. Record disagreements; do not
   drop a finding because the person disputes it, mark it "disputed" with
   their reason.
3. **Verdict** per the E1 pass criteria in the reference: every lens answered
   or a finding; no core decision Obvious or Blind (each is Major); earlier
   failures traced to the rule that prevents them.

## Phase 4: E2 — Systems Model

1. **Applicability.** If no GDD in scope has a Formulas section or numeric
   tuning values, record E2 as not applicable with that reason, verdict PASS
   with the note "E2 not applicable". Skip the rest of this phase and go to
   Phase 7: the record is still written (after "May I write"), stating "E2 not
   applicable" and the reason, so the phase gate finds it and a silent skip
   cannot be mistaken for a run.
2. **Choose the tool** with the person: Godot with `/playtest-data` set up →
   scripted bots via `bash .claude/scripts/playtest.sh`; otherwise a Python
   model of the GDD formulas at `tools/experience-model/` (ask before writing
   it), or a Machinations model or spreadsheet the person builds (then they
   paste the results). Use the GDDs' formulas and tuning values exactly, and
   cite each formula's GDD section in the model. A seeded run only.
3. **Strategies**: name the four for this game (ignorer, surface player,
   intended player, exploit search) and show them before running.
4. **Run and measure** over a long horizon: outcome per cycle, spread,
   resources over time, and how often each strategy's choice differs from the
   intended player's.
5. **Verdict** per the six E2 pass criteria in the reference. On the first run,
   propose the threshold for "clearly beats" with a rationale and let the
   person set it; record it so later runs use the same bar.

## Phase 5: E3 — Playtest

E3 needs people; this skill prepares and reads it, it does not invent it.

1. **Prepare** (if no session data yet): produce the observer sheet (the
   interest-curve log columns: time, boredom / confusion / delight, what was
   on screen, note), the chosen questionnaire (GEQ core or PXI: same one every
   run; tell the person to check its terms of use) and the five interview
   questions adapted to this game's nouns. If a `/playtest-panel` record
   exists for this scope (`production/qa/playtests/panel-*-[scope].md`), add
   its watch list to the observer sheet as rows to watch, labelled
   "predicted by the panel"; it never replaces a tester. On Godot, offer
   `/playtest-data setup` for telemetry and the F8 form. Ask before writing them to
   `production/qa/playtests/experience-kit-[scope].md`. Verdict for this run:
   **NOT ASSESSED** (nobody has played yet). Skip steps 2 and 3 and go to
   Phase 7: write a NOT ASSESSED E3 record (after "May I write") naming that no
   sessions exist and pointing at the kit, so `/gate-check production` reads
   NOT ASSESSED, not "no record". Then Phase 8.
2. **Read the evidence**: the person's logs, questionnaire scores and interview
   notes (pasted or in `production/qa/playtests/`), plus a `/playtest-data
   report` if telemetry ran. Fewer than 3 testers who have not read the design
   → say so; the verdict cannot be better than CONCERNS.
3. **Verdict** per the five E3 pass criteria. Flat stretches count only if
   they repeat across testers at the same point. On the first run, record the
   GEQ/PXI scores as the baseline. A FAIL names the pivot route:
   `/playtest-report` → GDD revision → E1 on the changed systems.

## Phase 6: Genre Success Checklist

- **`checklist draft`**: identify the genre from the concept. Read the matching
  library genre skill (`bash .claude/scripts/library.sh status`; inactive
  skills are read from `.claude/library/skills/`). Draft ten points ranked by
  how often they decide success in this genre, each with the question to ask,
  where **this** game answers it (GDD, pillar, tier) and the evidence to look
  for, from `.claude/docs/templates/genre-success-checklist.md`. Say the
  points are design judgement, not research. Show the draft; ask before
  writing it to `production/genre-success-checklist.md`.
- **`checklist score [milestone]`**: score each point Strong / Partial /
  Missing from evidence on disk (Experience Gate records, playtest reports,
  screenshots in `production/qa/evidence/`), citing the file for each. A
  point with no evidence is at best Partial. Apply the rules: every Missing
  is an action item; two or more Missing among points 1–4 is a warning.
  Ask before appending the row to the review log.

## Phase 7: Write the Record

Show the record, then ask: "May I write this to
`production/gate-checks/[YYYY-MM-DD]-experience-E[n]-[scope].md`?" It holds:
the core hypothesis, scope (systems and GDD paths), inputs, reviewer(s),
findings table (ID, grade, finding, evidence, affected GDD § section, owner,
status), the verdict, accepted risks (on CONCERNS, with the person's explicit
acceptance and date) and follow-ups.

Verdicts: **PASS** (no Major), **CONCERNS** (Major findings, each with an owner
and a planned fix, accepted by the person), **FAIL** (the core hypothesis
breaks), **NOT ASSESSED** (the step could not run, or part of its scope could
not: name which part and why). Precedence when parts differ: FAIL > CONCERNS >
NOT ASSESSED > PASS. Never upgrade NOT ASSESSED to PASS. A step recorded as not
applicable (E2 with no numeric rules) says so by name in the record, with the
reason.

Then, for each follow-up, ask before adding it to the affected GDD's Open
Questions section (or name the story to create): **follow-ups never live only
in the record.**

## Phase 8: Handoff

Close with the question tool, offering only the options that apply:

- E1 PASS/CONCERNS and the GDDs have Formulas → `/experience-gate e2`
- E1 FAIL → `/design-review [gdd]` or `/design-system [system]` on each Major's GDD
- E2 PASS/CONCERNS → `/gate-check technical-setup`, then `/create-architecture`
- E2 FAIL → `/balance-check`, then revise the formulas' GDDs
- E1 PASS/CONCERNS and no panel record for this scope → `/playtest-panel paper` (target-audience view of the design)
- E3 kit written and a playable build exists → `/playtest-panel build` first, to catch the obvious before testers
- E3 PASS/CONCERNS/FAIL and a panel record exists → `/playtest-panel calibrate`
- E3 kit written → `/prototype` or `/vertical-slice` (if no build), or "run the sessions, then `/experience-gate e3`"
- E3 PASS/CONCERNS → `/playtest-report` for each session, then `/gate-check production`
- E3 FAIL → `/playtest-report`, then `/quick-design` or `/design-system` on the failing systems
- No genre checklist yet → `/experience-gate checklist draft`
- Stop here

Mark the most pipeline-advancing option as recommended.

## Collaborative Protocol

1. **Independent first**: the E1 subagent never sees earlier conclusions.
2. **Show before writing**: every record, kit, model and checklist is shown in
   full first, then "May I write this to [path]?".
3. **Don't make design decisions**: name the weak decision and options for
   fixing it; the person picks.
4. **Evidence over assertion**: every finding cites a GDD section, a model
   output or a tester's words. No tester data → NOT ASSESSED, never a guess.
5. **The verdict is advice**; the person decides what to do with it. The phase
   gates read the record (`/gate-check`).
