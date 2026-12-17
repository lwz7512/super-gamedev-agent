# Studio Dashboard

`/studio-dashboard` docks a **Studio** pane beside the chat: where the game
stands in the seven phases, what the project holds, how much of the session's
context is left, and what Claude is running right now. It reads everything from
the project itself (`project.yaml`, git, the files on disk) and from the
session, and it changes nothing.

It is a Claude Code **mod** (a plugin of function hooks), not a skill: it lives
in [`tools/studio-dashboard/`](../../tools/studio-dashboard/README.md) and is
installed once.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install studio-dashboard --marketplace lwz7512/super-gamedev-agent
```

Answer `y` to add the marketplace, then choose a scope (user scope loads it in
every session). Or run it from a clone of this repository without installing:

```bash
claude --plugin-dir tools/studio-dashboard
```

## Commands

| Command | What it does |
|---|---|
| `/studio-dashboard` | Open the pane and read the project |
| `/studio-dashboard <folder>` | Watch another project folder (`~` works, relative paths are from the session's folder). Remembered across sessions |
| `/studio-dashboard here` | Go back to the session's own project |
| `/studio-dashboard refresh` | Read the project again now |

The pane opens by itself in the terminal's fullscreen layout when the window is
wide enough to dock it beside the transcript (about 144 columns); otherwise type
the command. The figures are read again after every turn.

On a short pane the header gets smaller instead of being cut: under 18 rows the
title loses its frame and stays as one centred line, under 12 the engine and
stage line goes, and under 10 the divider above the status line goes. The title,
the phase row and the status line always show; the statistics in between are
clipped to the rows left.

## What the pane shows

```
╭──────────────────────────────────────╮
│      ✦ ── Sands of Destiny ── ✦      │
╰──────────────────────────────────────╯
        Godot · Pre-Production
Concept › Systems › Tech › [Pre-Prod] › Prod › Polish › Release
TASK
✓ Wrote combat GDD › ● Review all GDDs › Experience gate
todo          ○ 7. Fix whatever the panel and the dry run find…
scene         – › ● Opening: Qasr at dawn › The River Road
scope         T0 Hypothesis Build · 14/32 tasks · by 2027-02-22
hours         6.5 h this week · 21.3 h since 2026-12-01

SESSION
context       █████████ 25% used · 150k of 200k left ░░░░░░░░░
session limit ████████████ 38% used · resets in 1h 12m ░░░░░░
weekly limit  ████ 13% used · resets in 3d 4h ░░░░░░░░░░░░░░░
cost          $1.50 (estimate)
sessions      41 since 2026-11-09
CODE          src/ lines and files · prototypes/ · uncommitted · tests
DOCS          GDDs · ADRs · gate checks · playtests · all .md
ART & AUDIO   images · audio · generated (AI of ledgered, by tool)
────────────────────────────────────────
skill /playtest-panel
● mcp openart › openart_generate_image 12s
```

| Part | Where it comes from |
|---|---|
| Title | Centred in a framed banner. `project.name` in `project.yaml`, else the heading of `design/gdd/game-concept.md`, else `design/game-brief.md`, else the folder's name |
| Phase row | `project.stage` in `project.yaml`. Earlier phases green, the current one a green block, later ones dim. An unset or unknown stage highlights nothing and says so (run `/start` or `/project-stage-detect`) |
| Task: step row | The checkpoint block in `production/session-state/active.md`: `**Last step:**` (✓, dim), `**Current task:**` (●, bold, half the row) and `**Next step:**`, each cut to its first clause. Without a Last step field the newest commit's subject stands in. Point at a step to underline it and open a card under the row with the field name, the checkpoint's Updated date and the full text. Without a checkpoint the row names the file it looks for |
| Task: todo | The next task: the first open top-level item (`- [ ]` at the line start) in the active milestone's checklist, cut to its first clause (a leading "7. " is kept). It skips items starting "Optional" and the one the checkpoint's `**Current task:**` names as "task N" (under a bold group line or heading naming "week W", when it says a week). Point at it for a card with the full text, its group, its open sub-items (done ones only counted, so the card holds what is left, not a log) and how many tasks are open. Without an active milestone or an open task there is no row |
| Task: scene | Where the content being built sits in the story, from the same checkpoint block: `**Previous scene:**`, `**Current scene:**` (●, bold, half the row) and `**Next scene:**`, laid out like the step row; point at one for its full text. Without any of the three fields there is no row |
| Task: scope | The active milestone: the file in `production/milestones/` with `> **Status**: Active`. Its title (the `# Milestone:` heading), its checklist as ticked of all (every `- [x]` and `- [ ]` line, sub-items included) and the first date on its `> **Target**:` line. A part it cannot find is left out; without an active milestone there is no row |
| Task: hours | Active Claude Code session time, measured from the timestamps in the project's transcripts in every Claude config dir on the machine (`~/.claude`, and each `~/.claude-*` a `CLAUDE_CONFIG_DIR` names, so an account switch loses nothing): gaps over 15 minutes count as idle, and two sessions open at once count once. Each refresh writes what it measured to `production/time-log.jsonl` (below) and sums the hours from that file. Shown this week (Monday to Sunday, UTC) and, when a file in `production/milestones/` has `> **Status**: Active`, since that milestone's `> **Decided**:` date (the scope row above names it). Transcripts are read incrementally, only the bytes added since the last refresh |
| context | This conversation's context window: used, and tokens left before it fills. Green, amber past 60%, red past 85% |
| session / weekly limit | Your plan's usage windows, the figures `/status` shows under Usage: the 5-hour session and the weekly limit (and a gateway's spend limit), with the time until each resets. Shown once Claude Code has a reading, after the first reply; API-key sessions report none |
| cost | The session's cost as `/cost` totals it: an estimate, not the bill |
| sessions | Saved Claude Code transcripts for the project's folder, and the date of the oldest |
| Code | Committed lines and files under the engine's code root (`engine.code_root`, else `src/`, `Assets/` or `Source/` by engine) and under `prototypes/`; uncommitted `+/−` lines; test files and `tests/scenarios/` |
| Docs | Git-tracked GDDs in `design/gdd/` (cross-reviews excluded), ADRs in `docs/architecture/`, `/gate-check` and Experience Gate records, playtest and panel records, and every `.md` under `design/`, `docs/` and `production/` |
| Art & audio | Git-tracked images and audio outside `production/`, `tests/` and evidence folders; "generated" counts `assets/provenance.yaml` entries (`/make-assets`), AI-made ones and per tool |
| Status line | What runs now: a **skill** (the Skill tool or a typed command), an **mcp** call (`server › tool`), a studio **script** (`.claude/scripts/…`, e.g. `godot-verify.sh run`), a subagent (**agent**), a **shell** command or another **tool**, with how long it has run and how many others run beside it. Idle, it names what ran last |

A figure that cannot be read says why (`n/a (no git)`, `n/a (no commits yet)`)
instead of showing 0, and problems met while reading are listed dim under the
statistics.

## What the numbers are not

- **Code lines are lines in the repository, not lines Claude wrote.** Git does
  not record who wrote a line; the uncommitted `+/−` beside it is this
  session's working change.
- **"context" and "session limit" are different meters.** The context bar is
  this conversation's room before it is compacted; the limit bars are your
  plan's allowance across all your sessions, the same numbers as `/status`.
- **"hours" is time in Claude Code sessions for this folder, not time worked.**
  Design on paper, playing the build and sessions in other folders are not
  seen; a pause of over 15 minutes counts as idle, shorter ones as active.
- **`production/time-log.jsonl` is the hours ledger; commit it.** One line per
  session and UTC day:
  `{"session":"<id>","day":"2026-12-16","minutes":42.5,"source":"claude-code"}`.
  A refresh replaces the rows of the transcripts it can still read (since the
  week or milestone start) and keeps every other row, so hours survive Claude
  Code deleting old transcripts (`cleanupPeriodDays`, 30 by default), an
  account switch, and sessions on another machine once the file is merged.
  Add work done outside Claude Code by hand, as a row without `session`:
  `{"day":"2026-12-17","minutes":90,"source":"manual","note":"paper playtest"}`.
  Rows without `session` are never rewritten. The file changes as you work, so
  it shows in the uncommitted count.
- **Elapsed time** on the status line moves whenever the pane redraws (every
  tool call and turn), not every second.

## Checking it

```bash
claude plugin validate tools/studio-dashboard
claude plugin test tools/studio-dashboard
```

The tests render the pane from a fixture project: title and highlighted phase,
an unset stage said rather than guessed, the status line for an MCP call and a
studio script, switching to another folder and back, the context bar and the
plan limit bars, the step row with and without a checkpoint, the todo row
(skipping optional and current tasks, with and without a current task, absent
without a milestone), the scene row with and without its fields, the scope row
and the hours row with and without an active milestone, hours across two config dirs after an
account switch, ledger rows that outlive their transcripts alongside a
hand-written row, and two sessions open at once counted once.
