# [Genre] Success Checklist — [Game Name]

*Created: [date] · Status: Active · Used at: every milestone review (`/milestone-review`), alongside the Experience Gate (`.claude/docs/experience-gate.md`)*

Ten points that decide whether a [genre] game is attractive and succeeds, drawn
from games that made the genre work ([reference game 1], [reference game 2],
…). They are ranked by how often they decide success. These are design
judgements from general knowledge of those games and the `[genre skill]`
library skill, not researched data.

## How to use it

At each milestone, score every point and record the result in the review log
below, citing the evidence:

- **Strong**: clearly delivered in what is built, with evidence (a playtest
  note, an Experience Gate record, a screenshot).
- **Partial**: designed but not yet built, or built but weak.
- **Missing**: not addressed, or evidence shows it failing.

Any point scored **Missing** becomes an action item for the next milestone.
**Two or more Missing among points 1–4** is a warning to resolve before the
next milestone starts.

## The checklist

| # | Point | The question to ask | Where this game answers it | Evidence to look for |
|---|---|---|---|---|
| 1 | **[Point]** | [Question] | [GDD, pillar or system, with tier] | [Experience Gate step, playtest, screenshot] |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
| 6 | | | | |
| 7 | | | | |
| 8 | | | | |
| 9 | | | | |
| 10 | | | | |

## Review log

| Date | Milestone | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | | |

---

## Worked example: adventure-management

From a desert trading game (read the desert's signs, trade between towns). It
shows the level of specificity each row needs: delete this section in a real
project. Reference games: Mount & Blade, Sunless Sea, Kenshi, Stardew Valley,
Darkest Dungeon, Recettear, Moonlighter, RimWorld.

| # | Point | The question to ask | Where this game answers it | Evidence to look for |
|---|---|---|---|---|
| 1 | **The two halves feed each other** | Does adventure produce what management needs, and does management unlock new adventure? Could a player skip either half and still do well? | Reading signs on the road feeds trading; trading buys tarps, then the shop, then caravans. | Experience Gate E2: the intended player clearly out-earns the surface and ignorer strategies. |
| 2 | **Each half has its own moment-to-moment pleasure** | Is management more than a spreadsheet? Is adventure more than walking? What small satisfaction does each give every few minutes? | Management: "I read it right and avoided the glut." Adventure: road signs, storms, travel events. | E3 interest-curve log: no repeated flat stretch; testers name a moment they enjoyed in each half. |
| 3 | **Meaningful risk and recovery** | Can the player lose something real without losing the run? Is the risk chosen and plannable, not arbitrary? | Storm tolls and the tarp bet; gluts; "failure costs goods and time, never the run". | E2 tarp-bet scenario; E3: testers describe a risk they took on purpose. |
| 4 | **Growth you can see and feel** | Is progress visible in the world, not only in a number? | Coin pouch and tarp bundle, shop tiers, caravans. | Screenshots of the world early vs late; testers notice the change unprompted. |
| 5 | **Player-authored stories** | Do the systems interact to create anecdotes players retell? | Clues tied to scheduled events; weather × market × route; sign variants. | E3 interview: testers tell a story of their own session. |
| 6 | **Mastery that changes how you play** | Does the player get better, not just richer? Do signs get subtler as the player learns? | "The player levels up, not the character"; subtler signs later. | Later sessions: faster, better reads; fewer misreads. |
| 7 | **The "one more trip" loop** | Are there short cycles (5–15 min) inside longer goals, each ending with an open hook? | One trip as the unit; an untested hunch or an almost-affordable upgrade carries over. | E3: testers want another trip at the end. |
| 8 | **Readable systems, low friction** | Does every number have a visible reason and every action clear feedback? Can chores be automated once mastered? | HUD reason lines, no quest markers; caravans automate known routes. | E1.3 usability review; E3 confusion moments in the log. |
| 9 | **A distinct identity and a one-sentence hook** | Can the game be pitched in one sentence and one image or clip? | "Trade by reading the desert's signs" plus the art style; the birds → tarp → storm moment. | A 30-second clip that explains the hook without narration. |
| 10 | **Scope the developer can finish and polish** | Is the current tier small enough to polish? Is anything growing past its tier? | Scope tiers, a fallback tier, the Experience Gate, `/scope-check`. | Milestone burn-down; no feature built outside its tier. |
