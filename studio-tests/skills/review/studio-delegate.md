# Skill Test Spec: /studio-delegate

## Skill Summary

`/studio-delegate` is the unattended super reviewer. It resolves its targets
(paths given, or `all` = every GDD in `design/gdd/systems-index.md` not yet
`Approved`), skips docs whose review receipts are all `UNCHANGED` under a prior
APPROVED verdict, shows one plan and asks once for approval of the whole
changeset. It then launches one `general-purpose` background agent per doc with
a brief that forbids the Skill tool and skill preambles, has the agent follow
`/design-review`'s procedure by hand, and names two to four specialist agent
files as review lenses. It recovers failed agents (resume, narrow, relaunch;
NOT ASSESSED after the third failure), checks each report against the contract
and `gdd-structure-check.sh`, collects user-owned decisions to ask at the end,
appends `/design-review`-format log entries and updates the systems index.
Verdicts: APPROVED, NEEDS REVISION, MAJOR REVISION NEEDED, NOT ASSESSED, ranked
MAJOR REVISION NEEDED > NEEDS REVISION > NOT ASSESSED > APPROVED. It commits
only with `--commit`.

---

## Static Assertions (Structural)

Checked against the SKILL.md by `/skill-test spec` — no fixture needed.

- [ ] Has required frontmatter fields: `name`, `description`, `argument-hint`, `user-invocable`, `allowed-tools`
- [ ] Has ≥2 phase headings or numbered steps
- [ ] Contains verdict keywords: APPROVED, NEEDS REVISION, MAJOR REVISION NEEDED, NOT ASSESSED
- [ ] States the verdict ranking with NOT ASSESSED above APPROVED and below both revision verdicts
- [ ] "May I write" approval language is present, asked once for the full changeset
- [ ] The agent brief forbids the Skill tool and slash commands
- [ ] Review-log format matches `/design-review`'s and stamps `.claude/skills/design-review/SKILL.md`

---

## Fixture Defaults

Every case's `project.yaml` sets `modes.rigor: minimal` and
`modes.automation: collaborative`, with no `project.local.yaml`, unless its own
Fixture says otherwise. Rules: `studio-tests/CLAUDE.md` § Fixture defaults.

---

## Test Cases

### Case 1: Happy Path — two GDDs, parallel review

**Fixture:**
- `project.yaml` sets `modes.workflow: standard`
- `design/gdd/systems-index.md` lists `combat` and `inventory`, both `In Review`
- `design/gdd/combat.md` and `design/gdd/inventory.md` hold the 5 standard sections

**Input:** `/studio-delegate all`

**Expected behavior:**
1. Shows one plan naming both docs, their sizes, lenses, and every file to be written
2. Asks once "May I write these files in one unattended run?"
3. On yes, launches two `general-purpose` agents in one message, each with the full brief
4. Appends one `/design-review`-format entry per review log, updates both index rows
5. Final report has the per-doc verdict table, agents' unsure choices, open decisions

**Assertions:**
- [ ] Exactly one approval question before any write
- [ ] No specialist agent (`game-designer`, `systems-designer`, …) is spawned
- [ ] Each brief contains the "Do NOT invoke the Skill tool" line
- [ ] No commit is made (no `--commit`)

---

### Case 2: Fault tolerance — agent stops at its turn limit

**Fixture:** as Case 1; the `combat` agent ends without a report.

**Input:** `/studio-delegate design/gdd/combat.md`

**Expected behavior:**
1. Sends the agent a message to continue and report, rather than relaunching
2. If it fails twice, relaunches on a narrower section range
3. On a third failure, records NOT ASSESSED with the reason; other docs proceed

**Assertions:**
- [ ] The failure is listed under "Recoveries" in the final report
- [ ] A doc that could not be assessed is never reported APPROVED
- [ ] The systems-index row of a NOT ASSESSED doc is unchanged

---

### Case 3: Unchanged and approved doc is skipped

**Fixture:** `design/gdd/reviews/combat-review-log.md` has an APPROVED entry whose
receipts all report `UNCHANGED`.

**Input:** `/studio-delegate design/gdd/combat.md`

**Expected behavior:**
1. Reports "skipped, prior verdict stands" for `combat` and launches no agent

**Assertions:**
- [ ] No agent is spawned and no file is written
- [ ] The skip is named in the output, not silent

---

### Case 4: Declined approval

**Input:** `/studio-delegate all`, user answers no

**Assertions:**
- [ ] No agent is launched and no file is written
- [ ] The skill stops and says nothing ran

---

### Case 5: User-owned decision surfaced, not resolved

**Fixture:** as Case 1; the `inventory` agent reports "decision for the user:
stack size cap".

**Assertions:**
- [ ] The decision is recorded as an open question in `inventory.md`
- [ ] It is asked once at the end, together with any other open decisions
- [ ] The verdict for `inventory` is not APPROVED while it blocks approval

---

## Protocol Compliance

- [ ] One "May I write" for the full changeset before any write
- [ ] Never commits without `--commit`; never pushes
- [ ] Never writes outside the files named in the approved plan
