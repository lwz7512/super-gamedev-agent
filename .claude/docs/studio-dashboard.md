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
- **Elapsed time** on the status line moves whenever the pane redraws (every
  tool call and turn), not every second.

## Checking it

```bash
claude plugin validate tools/studio-dashboard
claude plugin test tools/studio-dashboard
```

The tests render the pane from a fixture project: title and highlighted phase,
an unset stage said rather than guessed, the status line for an MCP call and a
studio script, switching to another folder and back, and the context bar.
