---
name: studio-delegate
description: "Super reviewer above the specialists: reviews and repairs GDDs (or ADRs, UX specs) unattended through fault-tolerant general-purpose agents, a shortcut for /design-review. Use to review or rework several design docs in parallel, to run a review with nobody at the keyboard, or when specialist agents stall, ask, or hit their turn limit."
argument-hint: "[doc-path ... | all] [--fix | --review-only] [--commit]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Agent, SendMessage, AskUserQuestion, Bash(git status*), Bash(git diff*), Bash(git log*), Bash(git add *), Bash(git commit *), Bash(wc *), Bash(bash .claude/scripts/gdd-structure-check.sh *), Bash(bash .claude/scripts/review-receipts.sh *)
model: opus
---

# Studio Delegate: the Super Reviewer

The studio's specialists (`game-designer`, `systems-designer`, `level-designer`,
`art-director`, …) each own one domain and are written for a person at the
keyboard. This skill sits **above** them: one reviewer that reads every domain's
rules, runs unattended in background agents, recovers when an agent fails, and
returns verdicts in the same words and log format as `/design-review`. Use it as
the fast path to a reviewed GDD set; the slower interactive skills remain for
work the user wants to steer line by line.

| Use | Instead of |
|---|---|
| Review one or many GDDs and fix what blocks approval | `/design-review` run once per doc, answering each widget |
| Rewrite a GDD after a decision, then review it | `game-designer` + `/design-review` by hand |
| Revise ADRs or UX specs after a GDD changed | `/propagate-design-change`, `/ux-review` interactively |
| Finish a run where a specialist stalled or asked a question no one answered | Restarting it with the user present |

Guide for readers: `.claude/docs/studio-delegate.md`.

It does **not** replace `/review-all-gdds` (cross-document holism),
`/experience-gate` (is it fun) or E3 playtests. Its verdicts are document
reviews, nothing more.

## Why not the specialist agents

Unattended, the specialists fail in four ways:

1. **Skill preambles need approval.** An agent's `skills:` frontmatter preloads
   skills, and many studio skills start with a `!` shell line (for example
   `yaml-helper.sh resolve_config`). A background agent cannot approve it, so it
   stops before doing anything.
2. **They are told to ask first.** Their prompt says "collaborative consultant,
   not an autonomous executor", so they stop to ask questions nobody answers.
3. **They have narrow tools.** Many have `disallowedTools: Bash`, so they cannot
   run a check script, hash a file or count lines.
4. **They have short turn limits.** `maxTurns: 20` is too few for a 60–120 KB
   GDD rewrite; the agent stops mid-edit with no report.

A `general-purpose` agent has none of these. It gets the specialists'
knowledge as **lenses**: the brief tells it to read
`.claude/agents/<specialist>.md` for the domains the doc touches and apply those
checklists itself. One agent, every relevant lens, no hand-offs to stall on.

## Phase 0: Parse Arguments, Scope and the One Approval

1. Resolve the targets: the paths given, or `all` = every GDD listed in
   `design/gdd/systems-index.md` whose status is not `Approved`. Read
   `project.yaml` for `modes.workflow` and the review mode; an absent key takes
   the default in `.claude/docs/config-resolution.md`, and the plan says it was
   defaulted. No systems index and no paths given: stop and say so.
   Run `wc -c` on each target; note sizes for the briefs.
2. Run `git status --short`. Any target with uncommitted changes the user made
   is listed in the plan; agents still edit it, but commits (if asked) never
   stage the user's own lines without saying so.
3. For each target, read its review log `design/gdd/reviews/<doc>-review-log.md`
   if present and run
   `bash .claude/scripts/review-receipts.sh check <log> <doc> design/registry/entities.yaml .claude/skills/design-review/SKILL.md`.
   All `UNCHANGED` with a prior APPROVED verdict → skip that doc and say so.
4. Show the plan in one message: each doc, size, mode (`--fix` default: review
   and fix blocking issues; `--review-only`: verdict and findings, no edits to
   the doc), the lenses each agent will apply, which docs run in parallel, what
   will be written (the docs, their review logs, the systems-index status
   lines), and whether commits happen (`--commit`, one per doc; otherwise none).
5. Ask **once**: "May I write these files in one unattended run?" This is the
   collaboration protocol's approval of the full changeset; after it, the run
   asks nothing more except for the decisions in Phase 4. Without a yes, stop.

## Phase 1: The brief

Every brief has these parts, in this order:

```text
Do NOT invoke the Skill tool or any slash command, and do not run the shell
preambles in skill files (they need approval you cannot get). Use
Read/Grep/Edit (and Bash only for read-only checks).
Read <repo>/.claude/skills/design-review/SKILL.md and follow its review
procedure by hand in <lean|full> mode, without its AskUserQuestion widgets.
Lenses: read <repo>/.claude/agents/<a>.md, <b>.md and apply their review
checklists yourself; do not spawn them.

Repo: <absolute path>.
Task: <one doc, one outcome>. Read it by section (Grep `^#`, then Read
ranges); it is <size> KB. Workflow tier: <full|standard|minimal>.
Context: <the decision, with the paths of its record: quick spec, art bible
section, approved sibling docs, game-brief or game-concept>.
Contract: <the exact rules other docs already depend on: function names,
fields, numbers, states; entities from design/registry/entities.yaml>.
Parallel work: <docs other agents are editing right now; differences caused
by them are cross-doc follow-ups, not blockers>.
Known open items: <questions the user still owns; record, do not resolve>.
Principle: <the project's design principle, e.g. MVP: keep it simple>.

Mark every change "(<decision tag> <date>)" or "(auto decision <date>)".
Edit only <file>. Do not commit. The user approved this unattended run.
[--fix:] Fix BLOCKING issues directly, re-check, up to 3 rounds. Fix
RECOMMENDED issues only when the fix is local and changes no contract.
[--review-only:] Do not edit the doc.
Never invent a number, name or rule another doc depends on: if a fix needs
one, leave the issue open and say so.

REPORT BACK (short): verdict (APPROVED / NEEDS REVISION / MAJOR REVISION
NEEDED / NOT ASSESSED), findings one per line as "[BLOCKING|RECOMMENDED]
<section>: <finding>", sections changed, choices you were unsure of, decisions
that belong to the user, and what other docs must now change.
```

"Choices you were unsure of" matters most: it brings out the agent's own
invented names and rules, so you can check them or ask the user.

Pick lenses by what the doc covers: `systems-designer` for formulas and
curves, `economy-designer` for resources, `level-designer` for spaces and
pacing, `ux-designer` for screens and flows, `narrative-director` for story,
`game-designer` always. Two to four lenses per doc; more dilutes the review.

## Phase 2: Running it

- **One doc per agent.** Never let two agents edit the same file.
- **Launch independent agents in parallel** in one message, `subagent_type:
  general-purpose`, in the background. Dependent work (a review after its
  rewrite) waits for the earlier report.
- **Order per doc:** rewrite (if asked), then review, then log, then commit (if
  `--commit`).
- **Follow-ups between agents.** When one agent's report changes what a
  still-running agent must match, send it a short message with the exact rule,
  rather than waiting and redoing its work.

## Phase 3: Recovering from failures

Fault tolerance is the point of this skill: a failed agent is recovered, not
reported as a failure.

| What happened | What to do |
|---|---|
| Agent stopped at its turn limit, no report | Send it a message: continue from where it stopped, then report. Its context is kept. |
| Agent ended without a report | Send it a message asking for the report only. |
| Agent asked for approval or a skill call was refused | Relaunch as `general-purpose` with the "Do NOT invoke…" line. Check `git status` first; usually nothing was written. |
| Agent edited a file outside its brief | `git diff` that file; revert only the agent's hunk, and tell the user. |
| Agent's report contradicts the contract | Send it the exact rule and ask it to correct and re-report. |
| Same agent fails twice | Relaunch fresh with a narrower task (one section range), then a second agent for the rest. |
| Third failure on one doc | Stop that doc: verdict NOT ASSESSED, reason stated. The other docs carry on. |
| Write-guard hook warns on each edit | Expected for an approved run; note it, do not change hooks. |
| Report says "decision for the user" | Do not resolve it. Record it as an open question in the doc and collect it for Phase 4. |

## Phase 4: Verify and decide

For each report, before trusting it:

1. Check it against the contract. Edit small mismatches yourself (a renamed
   field, a stale number) and say so.
2. Run `bash .claude/scripts/gdd-structure-check.sh <doc>` on every edited GDD;
   a required section missing at this workflow tier makes APPROVED impossible.
   If the script cannot run, the doc's verdict cannot be APPROVED: it is
   NOT ASSESSED (reason: structure check did not run) unless a revision
   verdict already applies.
3. Spot-read the sections the verdict turns on. If the agent called it APPROVED
   with a BLOCKING finding open, the verdict is NEEDS REVISION.
4. Close stale "needs revision" notes the work made untrue.
5. Collect every user-owned decision from all reports. Ask them together at the
   end in plain text (or one `AskUserQuestion`), never one per agent mid-run. A
   skipped question is not an answer: leave the item open.

**Verdict ranking**, for each doc and for the run as a whole (the worst doc
sets the run's line): MAJOR REVISION NEEDED > NEEDS REVISION > NOT ASSESSED >
APPROVED. NOT ASSESSED outranks APPROVED because an unchecked doc has not been
shown good; it never hides a known revision verdict. Every NOT ASSESSED names
its reason (agent failed three times, structure check did not run, doc
unreadable, skipped as unchanged is reported separately as "skipped, prior
verdict stands").

## Phase 5: Record

Per doc, as approved in Phase 0:

- Append to `design/gdd/reviews/<doc>-review-log.md` in `/design-review`'s
  format, so `/gate-check` and later reviews read it as one of theirs:

  ```text
  ## Review — [YYYY-MM-DD] — Verdict: [APPROVED / NEEDS REVISION / MAJOR REVISION NEEDED / NOT ASSESSED]
  Review mode: [lean / full] (studio-delegate, unattended) · Workflow: [full / standard / minimal]
  Specialists: general-purpose with lenses [list]
  Blocking items: [count] | Recommended: [count]
  Summary: [2-3 sentences]
  Prior verdict resolved: [Yes / No / First review]
  Findings:
  - [BLOCKING] [section]: [finding]
  [output of: bash .claude/scripts/review-receipts.sh hash <doc> design/registry/entities.yaml .claude/skills/design-review/SKILL.md <every other file the review read>]
  ```

  Stamping `design-review/SKILL.md` (the procedure followed) lets a later
  `/design-review` reuse this verdict on a byte-identical doc.
- Set the doc's status in `design/gdd/systems-index.md`: `Approved` only for
  APPROVED, `Needs Revision` for the two revision verdicts, unchanged for NOT
  ASSESSED.
- With `--commit`: commit only the files that doc's agent touched plus its log,
  by name, `docs(gdd): review <doc> — <verdict>`. Never stage other files.

## Phase 6: Report to the user

One summary, in this order:

1. A table: doc, verdict, blocking / recommended counts, changed (yes/no),
   commit (hash or none).
2. The agents' own choices you were unsure of (invented names, numbers, rules).
3. User decisions still open, each with the doc and section.
4. Cross-doc follow-ups the reports named, and what was not changed.
5. Recoveries: which agents failed and how each was recovered.
6. Next step: `/review-all-gdds` once every MVP GDD is APPROVED, then
   `/experience-gate`.

## Limits

- One approval covers the run; nothing outside the approved files is written.
- Never commits without `--commit` or the user asking; never pushes or opens a
  PR.
- A doc approved here and edited afterwards is not re-reviewed; say so.
- It reviews documents, not fun or builds: it never counts as `/experience-gate`
  or a playtest.
- Specialists are still the right choice for live, interactive work where the
  user is present to approve and answer.
