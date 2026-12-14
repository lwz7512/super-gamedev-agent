---
name: playtest-panel
description: "Runs a panel of simulated playtesters, each a persona with its own tastes, patience and skill, over the design (paper) or the running build's evidence (build), then compares them: where they agree, where taste splits them, and who the game is really for. COMPLETE/PARTIAL/NOT ASSESSED. Use alongside /experience-gate: after E1 for a target-audience view of the design, before E3 to find the obvious problems before real players, and after E3 to check which personas predicted the real players. Never replaces E3."
argument-hint: "[paper | build | calibrate] [scope] [--personas name,name,...]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Agent, AskUserQuestion, Bash(bash "*/.claude/skills/playtest-panel/../../hooks/yaml-helper.sh" resolve_config *), Bash(mkdir -p production/qa/playtests)
---

!`bash "${CLAUDE_SKILL_DIR}/../../hooks/yaml-helper.sh" resolve_config --keys review_mode,automation,workflow,engine.name,project.stage`

Resolved above — use as-is. No block → defaults in
`.claude/docs/config-resolution.md`.

# Playtest Panel

The Experience Gate asks one reviewer (E1), a model (E2) and real players (E3)
whether the loop is engaging. None of them asks **for whom**. A panel of
simulated players with different tastes does: a speedrunner, a story reader
and a ten-minute casual player will disagree, and the disagreement shows who
the game serves, who it loses and where.

Simulated players are cheap and fast, and they are not players. Every record
this skill writes says so in its first line, and **nothing here counts as an
E3 tester**. The panel finds hypotheses for E3 to confirm or kill.

Every `AskUserQuestion` call follows `.claude/docs/automation-modes.md`.

## Phase 1: Mode and Scope

- **`paper [scope]`**: personas play the design in their heads. Inputs: the
  brief or the GDDs in scope. Best right after `/experience-gate e1`.
- **`build [scope]`**: personas react to evidence from the running game.
  Best on the first playable build, before booking E3 testers.
- **`calibrate [scope]`**: after an E3, compare the last panel's predictions
  with what the real testers did. Phase 6.
- **No argument**: suggest one and confirm with the question tool: an E3
  record newer than the last panel → `calibrate`; build evidence on disk
  (below) → `build`; otherwise `paper`.

**Scope** is the loop under test, as in `/experience-gate` (`mvp`, `t1-slice`).
Blank → `mvp`. Read the core hypothesis from the newest
`production/gate-checks/*-experience-*.md`; if none, draft it from the
brief/concept the same way `/experience-gate` Phase 2 does and have the person
confirm it. Do not run on an unconfirmed hypothesis.

## Phase 2: The Panel

The project's panel lives in `design/playtest-personas.md`, so every run uses
the same people and runs compare.

**No panel file yet:** read the target audience (brief "Who it's for", concept
Target Audience and pillars, the genre) and propose **five** personas from
`references/persona-cards.md`, adapted to this game:

- **two in the target audience** (they should love it; if they don't, that
  is the finding),
- **one adjacent** (likes the genre, not this game's angle),
- **one outside** (a casual or impatient player: the store-page browser),
- **one stress persona** chosen by genre (min-maxer for systems games,
  completionist for content games, accessibility-first for action games).

Show the cards and ask the person to keep, edit, swap or add (3–7 personas).
Then ask: "May I write the panel to `design/playtest-personas.md`?" A run
without a saved panel is allowed but recorded as "ad hoc panel".

**Panel file exists:** show the names and one-liners; `--personas` narrows
the run to the named ones. Ask before editing the file.

## Phase 3: Gather Inputs (pasted, never paths only)

**paper:** at `workflow: minimal`, `design/game-brief.md`. Otherwise the
concept's pillars and core loop, and from each GDD in scope its Overview,
Player Fantasy, Detailed Rules and UI/feedback notes (find headings with the
Grep tool, `^#`, and read those ranges). Add `design/ux/` specs for the first
screens if they exist. Do **not** pass E1/E2 findings or earlier panel
records.

**build:** collect what exists and list it:
- `/play-verify` output: screenshots and filmstrips under
  `production/qa/evidence/` and `tests/scenarios/` results (pass the image
  paths; the agent opens them),
- the newest `/playtest-data report` and prototype `REPORT.md`,
- the controls (the input map or the brief's controls line).

If there is **no screenshot of the game in scope**, `build` cannot run: say
so, offer `/play-verify write <first five minutes of the loop>` or
`/play-verify smoke`, or `paper` instead. Do not run `build` on text alone:
that is a paper run mislabelled.

## Phase 4: Run the Panel

Spawn one `playtester` agent **per persona, all in one message, in parallel**
(coordination rules, Parallel Task Protocol). Each brief holds: the goal
("play this as [persona] and report whether you would keep playing, and
why"), that persona's card only, the mode, the hypothesis and scope, the
pasted inputs, and the image paths for `build`. Ask each to return the report
format in its agent file and write no files. Never pass one persona's report
to another.

When a report comes back, recheck it before comparing: every Session walk row
cites a source or says `(guess)`, and "What I could not assess" is filled. A
report that reads like a different persona (a casual player quoting build
stats) is sent back once with the card quoted.

Run in every `review_mode`, `solo` included: the panel is the point of the
skill, not a review gate.

If a persona agent fails or returns no report, retry it once; still nothing →
that persona is **NOT ASSESSED** in the record, by name.

## Phase 5: Compare and Record

Read all reports, then build the comparison. You are the analyst here, not
another persona: cite the persona and their source for every line.

1. **Keep-playing table**: persona, target/adjacent/outside/stress, Yes / Maybe
   / No, the moment they stop, confidence.
2. **Consensus** (≥ 60% of the personas that reported, rounded up; say how
   many reported): the same problem or pleasure at the same point. Consensus
   problems are the strongest findings.
3. **Taste splits**: one persona loves what another hates. Not defects: these
   say who the game is for. Name the pillar each side lines up with.
4. **Target-audience alarms**: a target persona answers **No**, or misses the
   core skill. Each one is a finding for the designer.
5. **Watch list for E3**: every point where a persona got bored, confused or
   quit, as a row for the E3 observer sheet ("At the first shop, watch
   whether testers skip the item text").
6. **Coverage gaps**: everything personas marked "could not assess", grouped.

**Panel status** (this skill gates nothing; the status says how much ran):
- **COMPLETE**: every persona returned a report with at least Medium confidence.
- **PARTIAL**: some persona was NOT ASSESSED or Low confidence; name them and why.
- **NOT ASSESSED**: no persona could run (missing inputs); name the input.

Show the record, then ask: "May I write this to
`production/qa/playtests/panel-[YYYY-MM-DD]-[mode]-[scope].md`?" Its first
line is always:

> **Simulated personas, not players.** This record is a hypothesis for E3 and
> does not count toward the Experience Gate's E3 testers or the playtest count.

Then the hypothesis, mode, scope, panel file (or "ad hoc"), inputs, the
comparison sections above, the status, and each persona's full report as an
appendix.

Route findings (offer, do not run): design problems → `/quick-design` or
`/design-system` on the named GDD; numbers → `/balance-check`; defects seen
in screenshots → `/bug-report`; confusion in the first minutes → `/ux-review`.

## Phase 6: Calibrate (after E3)

Read the newest panel record for the scope and the E3 record plus its
`/playtest-report`s. For each watch-list row and each persona's quit point,
mark: **confirmed** (real testers hit it), **not seen**, or **missed** (testers
hit a problem no persona predicted). Per persona: hits / predictions. Fewer
than 3 E3 testers → say so; calibration is NOT ASSESSED for that run.

Propose card edits for personas that were consistently wrong (show the diff;
ask before editing `design/playtest-personas.md`). Ask before appending the
calibration to the panel record.

## Phase 7: Handoff

Close with the question tool, offering only what applies:

- paper run, no E2 yet and the GDDs have Formulas → `/experience-gate e2`
- build run → `/experience-gate e3` (the watch list goes into its kit)
- target-audience alarms → the named GDD's `/quick-design` or `/design-system`
- calibrate done → stop, or `/playtest-panel paper` on the next scope
- Stop here

## Collaborative Protocol

1. **Independent personas**: separate agents, no shared reports, no earlier
   conclusions.
2. **Show before writing**: the panel, the record and card edits are shown in
   full, then "May I write this to [path]?".
3. **Taste is data, not a verdict**: a split is reported, never averaged away.
4. **Simulation is labelled** in every record, and never offered as E3 evidence.
5. **Don't make design decisions**: name what lost which persona; the person
   decides whether that player matters.
