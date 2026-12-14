# Experience Gate and Genre Success Checklist

**What it is.** A check that the game your GDDs describe is *fun*, run after
the GDDs pass review and before any architecture or code. The GDD reviews
(`/design-review`, `/review-all-gdds`, `/consistency-check`) check that the
documents are complete and agree with each other. **None of them checks
whether the game is engaging.**

**Why it exists.** It comes from a project where all 31 GDDs passed review and
the vertical slice still failed on fun. Players ignored the clue system the
whole loop was built around, because the price panel alone was enough to play
well. That is the kind of flaw this gate is built to catch on paper and in
numbers, before weeks go into building it.

## How to run it

**Before you start**, have: the MVP GDDs passed by `/design-review`, a
`/review-all-gdds` report that is not FAIL, and the core loop named in
`design/gdd/game-concept.md`. At `workflow: minimal`, `design/game-brief.md`
is enough.

**Design phase, before architecture:**

1. **`/experience-gate e1`**, right after `/review-all-gdds`.
   You confirm the core hypothesis sentence, then read the independent
   reviewer's findings and mark any you dispute.
   *You get:* the E1 record (paper review).
2. **`/experience-gate e2`**, once E1 is done.
   You pick the tool (Godot bots, a Python model or Machinations) and, on the
   first run, set how big a win counts as "clearly".
   *You get:* the E2 record, or "not applicable" if no GDD has numbers.
3. **`/experience-gate checklist draft`**, at the same time.
   You approve or edit ten success points for your genre.
   *You get:* `production/genre-success-checklist.md`.
4. **`/gate-check technical-setup`**.
   It reads the E1 and E2 records. On CONCERNS, you decide whether to accept
   the risks.
   *You get:* the go-ahead to start architecture.

**First playable build (prototype or vertical slice):**

5. **`/experience-gate e3`**, run twice.
   The first run gives you the tester kit. Play the build with 3 or more
   people who have not read the design. The second run reads their logs,
   questionnaire scores and interview notes.
   *You get:* the E3 record (playtest).
6. **`/gate-check production`**.
   It reads the E3 record as the proof that the core loop is fun.
   *You get:* the go-ahead to start production.

**Every milestone:**

7. **`/milestone-review`**.
   It scores each checklist point Strong, Partial or Missing, citing the
   evidence.
   *You get:* a scored row in the checklist's review log, and an action item
   for each Missing point.

**Reading a verdict.**

- **PASS**: go to the next step.
- **CONCERNS**: every Major finding gets an owner and a planned fix. Accept
  them explicitly, then go on.
- **FAIL**: stop. Revise the GDDs the findings name, then run E1 again on the
  changed systems.
- **NOT ASSESSED**: something was missing (no GDDs in scope, nobody played).
  Supply it and run the step again; it never counts as a pass.

**Where things land.** Each step writes
`production/gate-checks/YYYY-MM-DD-experience-E<n>-<scope>.md`, and only
after you approve it. Every follow-up is also added to the affected GDD's Open
Questions, so it cannot live only in the record. The rest of this page is the
reference for each step: its method, its pass criteria and its sources.

## The three steps

Each step has stronger evidence than the last.

| Step | Evidence | Answers |
|---|---|---|
| **E1 Paper review** | The GDDs, judged with Schell's lenses, the interesting-decision test and usability heuristics | Is the loop built to be interesting? Where is it weak or boring on paper? |
| **E2 Systems model** | A simulation of the GDD formulas with player strategies | Do the numbers make the core skill necessary and rewarding, with no dominant or flat strategy? |
| **E3 Playtest** | Real players, an interest-curve log, a standard questionnaire, an interview | Is it actually fun, and do players use the core skill? |

A later step never replaces an earlier one, and **only E3 can confirm "not
boring"**. E1 and E2 make it cheaper to reach a passing E3.

## When it runs

| Moment | Steps | Scope |
|---|---|---|
| After `/review-all-gdds`, **before `/create-architecture`** and before implementation passes the skeleton | E1, then E2 | The MVP loop: the systems one trip / run / match / day touches |
| The first build where the loop is playable (prototype, vertical slice or MVP build) | E3 | That build |
| Before each later tier or milestone's production starts | E1 and E2 on the additions, then E3 on the slice | The new systems and their neighbours |
| After any major design change (a pivot, a new core system) | E1 on the changed systems | The changed systems and their neighbours |
| Alongside E1 and before and after E3 (optional, recommended) | `/playtest-panel` paper → build → calibrate | Same scope as the step it supports |

At every milestone the game is also scored against the project's ten-point
genre checklist (below), from `/milestone-review`.

**Phase gates.** `/gate-check technical-setup` (Systems Design → Technical
Setup) reads the E1 and E2 records; `/gate-check production` (Pre-Production →
Production) reads the E3 record as the evidence for "core loop fun is
validated". Per-tier rules are in the gate definitions under
`.claude/skills/gate-check/references/`.

## Verdicts and findings

Each step ends with one verdict in the project's gate vocabulary:

- **PASS**: no Major findings.
- **CONCERNS**: Major findings exist, each with an owner and a fix planned in a
  GDD revision or a story; the person accepts them explicitly, and the record
  says so with the date.
- **FAIL**: a finding breaks the core hypothesis (the loop is not interesting,
  the numbers make the core skill useless, or players do not use it). Work on
  that tier stops until the design is revised.
- **NOT ASSESSED**: the step could not run (no GDDs in scope, no model, nobody
  played). Never counts as a pass.

Findings are graded **Major** (would make a player stop playing or ignore a
core system) or **Minor** (weakens the experience but does not break it).

Each record holds: scope, inputs, reviewer, findings (grade, evidence, affected
GDD and section), verdict and follow-ups. **Follow-ups go into the affected
GDD's Open Questions or into a story, never only into the record.**

### The project's core hypothesis

Every step tests the same sentence, written once at the top of the first record
and copied forward: *"The loop is fun because the player [core skill], which
[why it matters]."* It comes from the concept's pillars and the core GDD's
Player Fantasy. Example: "Trading is fun because the player reads the desert's
signs before the market shows the change." When a record names the **core
skill**, it means the verb in that sentence.

---

## E1 — Paper review

**Goal:** find weak, flat or boring parts of the loop before they are built.

**Reviewer:** an independent `game-designer` subagent that sees only the
concept, the systems index and the GDDs in scope, not earlier review
conclusions, then the person. The independent pass runs first so its findings
are not anchored on the developer's view. In `review_mode: solo` the skill
still runs the independent pass: it is the point of E1.

**Inputs:** `design/gdd/game-concept.md`, `design/gdd/systems-index.md`, the
GDDs in scope (by section: Player Fantasy, Detailed Rules, Formulas, Acceptance
Criteria), any earlier playtest or pivot notes (`prototypes/*/REPORT.md`,
`production/qa/playtests/`), and the HUD/interaction specs if they exist.

### E1.1 Schell's lenses

From Jesse Schell, *The Art of Game Design: A Book of Lenses*. Answer each in
writing, citing the GDD rule that answers it, or record "not answered" as a
finding.

| Lens | Question for the loop in scope |
|---|---|
| **Curiosity** | What question does the player carry from one cycle to the next? Does every session leave an untested hunch? |
| **Surprise** | What can surprise a player on their 5th cycle that did not on their 1st? |
| **Meaningful Choices** | List every decision in one cycle. For each: are there two or more reasonable options, and does the right one depend on what the player learned? |
| **Interest Curve** | Sketch interest minute by minute over one cycle. Where are the flat stretches, and how long are they? |
| **Skill vs. Chance** | When an outcome is good, is it because the player played well? Can they tell skill from luck afterwards? |
| **Reward** | What does a correct play give: resources, knowledge, a visible change? Is it shown loud enough to be felt? |
| **Economy** | Is there one dominant purchase, build or route? Does the currency have something that matters to be spent on? |
| **Flow** | Is there a point where the player has no doubt left (too easy) or no idea (too hard)? |
| **Problem Solving** | What problem is the player solving each cycle, in their own words? Does it change from cycle to cycle? |
| **Visible Progress** | After 30 minutes, what in the world (not in a menu) shows the player got somewhere? |

### E1.2 Interesting-decision test

From Sid Meier's "a game is a series of interesting decisions". Classify
**every** decision in one cycle of the loop:

- **Interesting**: more than one option is reasonable, and the best one
  depends on information the player gathered.
- **Obvious**: one option is always best. *Major if it is a core decision.*
- **Blind**: the player has no way to tell the options apart. *Major if it is a
  core decision.*

### E1.3 Usability heuristics

Run the HUD and interaction specs (or the GDDs' UI Requirements) against a game
usability list: Desurvire's PLAY / HEP heuristics, or the UX pillars in Celia
Hodent, *The Gamer's Brain*. At minimum answer: can the player tell **what can
be interacted with**, **what each HUD element means**, and **what changed after
an action**?

### E1 pass criteria

- Every lens is answered with a GDD rule, or its gap is a recorded finding.
- No core decision is Obvious or Blind.
- Each failure from an earlier prototype or playtest (if any) is traced to the
  GDD rule that now prevents it.

---

## E2 — Systems model

**Goal:** prove with numbers that the core skill is necessary and rewarding,
and that the systems are neither flat nor exploitable.

**Applies when** the GDDs in scope define numeric rules (Formulas sections,
prices, damage, rates, spawn tables). A game with none (a pure narrative or a
puzzle game with fixed solutions) records E2 as **not applicable** with that
reason; it is then not a gate item.

**Tool**, in order of preference: a headless simulation in the game itself
(`/playtest-data simulate` with scripted `SgaBot`s on Godot); a script or
spreadsheet of the GDD formulas; a Machinations model (machinations.io). The
model uses the GDDs' formulas and tuning values **exactly**, not
approximations. `/balance-check` reads the same formulas and is a good first
pass for outliers.

**Strategies to simulate** (name them for the game):

1. **Ignorer**: never uses the core skill; takes the simplest default action
   every cycle.
2. **Surface player**: uses only what the UI shows directly (prices on screen,
   visible stats), never the deeper information the core skill reads.
3. **Intended player**: uses the core skill as the GDDs intend.
4. **Exploit search**: loops, repeats, hoarding, waiting out events, any
   degenerate cycle the rules allow.

**Measure** over a long run (for example 100 in-game days, 50 runs or 200
matches): outcome per cycle, the spread of outcomes, resources over time, and
how often each strategy's choice differs from the intended player's.

### E2 pass criteria

- **The core skill is the only early source**: the surface player cannot
  predict what the core skill reveals.
- **Skill pays clearly**: the intended player clearly beats the ignorer and the
  surface player, and the gap can be traced to specific uses of the core skill.
  The size of "clearly" is set at the first run and recorded with its rationale.
- **Ignoring it costs**: the ignorer visibly loses at the moments the GDDs say
  it should (the onboarding lesson, the first hazard).
- **No dominant or degenerate strategy**: the exploit search finds nothing that
  beats skilled play without using the skill.
- **Not flat**: values move enough that two cycles in a row are not the same
  decision.
- **Bounded**: no value leaves its documented bounds over the run.

---

## E3 — Playtest

**Goal:** confirm with real players that the loop is fun and that they use the
core skill.

**Testers:** at least 3 who have not read the design (one session each, about
30–60 minutes), plus the developer's own run. Three is enough to see repeated
problems; more give firmer results.

**Method:**

1. **Silent play**: no instructions beyond the controls; the observer does not
   help.
2. **Interest-curve log**: the observer timestamps boredom (idle, looking away,
   repeating an action), confusion (hesitating, asking) and delight (a
   reaction, a comment), with what was on screen. On Godot, `/playtest-data`
   telemetry and the F8 feedback form add the funnel and the stall points.
3. **Questionnaire after the session**: the **Game Experience Questionnaire
   (GEQ)** core module or the **Player Experience Inventory (PXI)**. Use the
   same one at every E3 so scores compare; check its terms of use first.
4. **Interview**, five questions, answers recorded in the player's own words
   (adapt the nouns to the game):
   - Why did your best [play / trade / run] work out?
   - Was there anything in the world you looked at closely? Why?
   - When did you feel bored or lost?
   - What would you do on your next [cycle]?
   - What did the [clues / signals / tells] feel like: hints, instructions or
     noise?

Each tester's session is also written up with `/playtest-report`, so the
Polish gate's playtest count includes them.

### E3 pass criteria

- **Noticed**: each tester notices and acts on the core skill's information
  within the first 5 minutes, unprompted.
- **Traced**: each tester explains a good outcome by pointing to the core
  skill.
- **Not instructions**: no tester describes the core skill's information as
  instructions to follow (it must feel like their own read).
- **The bet is understood**: a tester who takes a deliberate risk can say why,
  in world terms.
- **Not boring**: no flat stretch in the interest-curve log repeats across
  testers at the same point in the loop. The first run's GEQ/PXI scores become
  the baseline later runs must not fall below.

A failed E3 is a **FAIL** for that tier and triggers a pivot review:
`/playtest-report`, then a GDD revision (`/design-system` or `/quick-design`),
then E1 on the changed systems.

---

## Playtest panel (simulated players)

E1 has one reviewer, E2 has strategies, E3 has whoever you could recruit.
None of them asks **for whom** the loop is fun. `/playtest-panel` runs a
saved panel of personas (`design/playtest-personas.md`), each a `playtester`
agent with its own tastes, patience and skill, and compares them: consensus
problems, **taste splits** (who the game serves and who it loses), alarms when
a target-audience persona would quit, and a watch list.

| Mode | When | Feeds |
|---|---|---|
| `paper` | After E1, on the same scope | Designer follow-ups; E1's findings can be checked against the target personas |
| `build` | First playable build, before booking E3 testers | The E3 kit's observer sheet (watch list) |
| `calibrate` | After E3 | Which personas predicted the real testers; card fixes |

**It is never E3 evidence.** Personas are hypotheses about players. A panel
record does not count toward E3's three testers, the playtest count or any
gate, and every record says so in its first line. The panel makes E3 cheaper,
the way E1 and E2 do; it does not stand in for it.

## Genre success checklist

Ten points that decide whether a game **in this genre** is attractive and
succeeds, drawn from the games that made the genre work and ranked by how often
they decide success. It complements the Experience Gate: the gate asks "is our
loop fun?", the checklist asks "are we delivering what this genre's players
come for?".

- **Drafted once**, after the concept and the first GDDs, by `/experience-gate
  checklist draft`: from the matching library genre skill (`platformer`,
  `roguelike`, `rpg`, `puzzle`, `tower-defense`, `card-game`, `fps-shooter`,
  `survival-crafting`, `visual-novel`; read it from
  `.claude/library/skills/` if it is not active) and the genre's reference
  games. Each point names where **this** game answers it and what evidence
  would show it. Points are design judgement, and the file says so.
- **Scored at every milestone** (`/milestone-review`, or `/experience-gate
  checklist score`): **Strong** (delivered in what is built, with evidence),
  **Partial** (designed but not built, or built but weak), **Missing** (not
  addressed, or evidence shows it failing).
- **Rules:** any Missing point becomes an action item for the next milestone.
  **Two or more Missing among points 1–4** is a warning to resolve before the
  next milestone starts. Each score is a row in the file's review log.

The template carries a worked example for adventure-management games.

---

## Sources

- Jesse Schell, *The Art of Game Design: A Book of Lenses* (E1.1).
- Sid Meier, "a game is a series of interesting decisions" (E1.2).
- Heather Desurvire et al., PLAY / HEP game usability heuristics; Celia Hodent,
  *The Gamer's Brain* (E1.3).
- Machinations, machinations.io (E2).
- IJsselsteijn, de Kort and Poels, Game Experience Questionnaire (GEQ); Abeele
  et al., Player Experience Inventory (PXI) (E3).
- Tracy Fullerton, *Game Design Workshop* (playtest method for E3).

These references come from general knowledge and were not re-checked online.
