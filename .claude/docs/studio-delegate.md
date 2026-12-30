# Super Reviewer — Design Docs Reviewed and Repaired Unattended

The studio's specialists each own one domain and are written for a person at
the keyboard: they ask before acting, stop at short turn limits and cannot run
the shell lines their own skills start with. That is right for live design
work and wrong for "review these six GDDs while I am away". `/studio-delegate`
is the reviewer above them: one approval up front, then background agents that
apply every relevant specialist's checklist, recover when an agent fails, and
write the same verdicts and review log as `/design-review`.

| You want | Run | Writes |
|---|---|---|
| Review one doc and fix what blocks approval | `/studio-delegate design/gdd/<doc>.md` | the doc, its review log, its systems-index row |
| Review every GDD not yet approved | `/studio-delegate all` | the same, per doc, in parallel |
| A verdict only, no edits to the doc | `/studio-delegate <docs> --review-only` | review logs and index rows |
| One commit per reviewed doc | add `--commit` | commits, never a push |

It is a shortcut for `/design-review`. It does not replace `/review-all-gdds`
(how the GDDs fit together), `/experience-gate` (whether the design is fun) or
a playtest. Its verdicts are document reviews, nothing more.

## Where it sits

```text
          /studio-delegate  (one approval, many docs, unattended)
                 │  briefs general-purpose agents, one per doc
                 ▼
   agent ── reads /design-review's procedure, follows it by hand
         └─ reads 2-4 specialist files as lenses:
            game-designer · systems-designer · economy-designer
            level-designer · ux-designer · narrative-director
```

The specialists are not spawned. Their agent files in `.claude/agents/` are
read as checklists, so a review gets their knowledge without their approval
prompts, narrow tool lists or turn limits. `game-designer` is always a lens;
the others are picked by what the doc covers. More than four dilutes the
review.

## How a run goes

1. **Scope.** The targets are the paths given, or `all`: every GDD in
   `design/gdd/systems-index.md` whose status is not `Approved`. A doc whose
   review receipts are all unchanged since an APPROVED verdict is skipped,
   and the report says so.
2. **One approval.** The plan lists each doc, its size, its lenses, what runs
   in parallel and every file that will be written. One "May I write these
   files in one unattended run?" approves the whole changeset. No yes, nothing
   runs.
3. **Briefs.** Each agent gets a brief that forbids the Skill tool and the
   skills' shell lines, names the doc, the decisions and contract other docs
   depend on, the docs other agents are editing, the questions that belong to
   you, and asks it to report the choices it was unsure of.
4. **Review and fix.** With the default `--fix`, an agent fixes blocking issues
   in up to three rounds, and recommended ones only when the fix is local and
   changes no contract. It never invents a number, name or rule another doc
   depends on.
5. **Verify.** Each report is checked against the contract, the doc goes
   through `gdd-structure-check.sh`, and the sections the verdict turns on are
   read. An APPROVED with a blocking finding still open becomes NEEDS REVISION.
6. **Record.** Each doc gets a review-log entry in `/design-review`'s format,
   stamped against `.claude/skills/design-review/SKILL.md` so a later
   `/design-review` of the unchanged doc reuses the verdict, and its
   systems-index row is updated.
7. **Report.** A table of verdicts, the agents' own choices to check, your
   open decisions (asked together at the end, never one per agent mid-run),
   cross-doc follow-ups, and every recovery.

## When an agent fails

Fault tolerance is the point. A failed agent is recovered, not reported as
done:

| What happened | What the run does |
|---|---|
| Stopped at its turn limit | Tells it to continue and report; its context is kept |
| Ended without a report | Asks it for the report only |
| Asked for approval, or a skill call was refused | Relaunches it as a general-purpose agent with the no-skills brief |
| Edited a file outside its brief | Reverts only that agent's change and tells you |
| Failed twice | Relaunches on a narrower section range |
| Failed three times | That doc is NOT ASSESSED, with the reason; the other docs carry on |

## Verdicts

The same words as `/design-review`, so `/gate-check` reads the logs as its
own. Ranked worst first, and the worst doc sets the run's line:

**MAJOR REVISION NEEDED > NEEDS REVISION > NOT ASSESSED > APPROVED**

NOT ASSESSED outranks APPROVED because an unchecked doc has not been shown
good, and never hides a known revision verdict. Each one names its reason: an
agent failed three times, the structure check did not run, or the doc could
not be read. Only APPROVED sets a systems-index row to `Approved`.

## Limits

- One approval covers the run; nothing outside the approved files is written.
- No commits without `--commit`, and never a push or a pull request.
- A doc approved here and edited afterwards is not re-reviewed.
- It never counts as `/experience-gate` or a playtest.
- For design work you want to steer line by line, the interactive skills and
  the specialists are still the right tools.

The procedure itself: `.claude/skills/studio-delegate/SKILL.md`. Its test
spec: `studio-tests/skills/review/studio-delegate.md`.
