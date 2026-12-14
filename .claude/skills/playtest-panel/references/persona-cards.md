# Persona Cards

Starting points for `/playtest-panel`. Adapt each to the game (its genre, its
platform, its audience) before use: a "story reader" for a roguelike is not
the one for a visual novel. Cards are design judgement, not audience research;
`calibrate` corrects them against real testers over time.

## Card format

Every card in `design/playtest-personas.md` has these fields. A persona
missing a field plays as a generic player, which is the thing the panel
exists to avoid.

```markdown
### [Name] — [one-line archetype]
- **Panel role:** target | adjacent | outside | stress
- **Loves:** [2–4 specific things]
- **Hates:** [2–4 specific things]
- **Knows:** [genres and the kind of games they compare to]
- **Skill:** new to the genre | comfortable | expert
- **Plays by:** [rushing, exploring, reading everything, skipping text, optimising, ...]
- **Patience:** [minutes or cycles before they quit when nothing grabs them]
- **Quits when:** [the specific thing that ends their session]
- **Session:** [where and how long: 10 minutes on a phone, a 2-hour evening]
```

## Archetypes

| Archetype | Loves | Hates | Patience | Good stress test for |
|---|---|---|---|---|
| **Ten-minute casual** | Instant clarity, short sessions, visible progress | Tutorials, menus before play, losing progress | 3–5 min | Onboarding, first screen, store-page promise |
| **Genre veteran** | Depth, mastery, fresh twists on the formula | Hand-holding, "simplified" versions of mechanics they know | Long, if the depth shows early | Whether the core skill has depth |
| **Min-maxer** | Numbers, builds, finding the best strategy | Hidden numbers, randomness that cancels skill | Long, until they solve it | Dominant strategies, exposed formulas |
| **Speedrunner** | Tight controls, skips, routing, restart speed | Unskippable scenes, slow menus, forced waits | Long for control, short for friction | Input feel, friction, restart loop |
| **Story reader** | Characters, lore, reasons to care | Text walls with no stakes, gameplay that ignores the story | Medium | Narrative hook, pacing of text |
| **Explorer** | Secrets, side paths, a world that rewards looking | Invisible walls, empty spaces, strict timers | Long while the world surprises | Level reward density, curiosity hooks |
| **Completionist** | Checklists, collectibles, 100% | Missable content, unclear completion | Long | Content depth, tracking UI, grind |
| **Social / competitive** | Rivals, leaderboards, sharing moments | Solo-only with nothing to show | Medium | Replay motive, shareable moments |
| **Relaxed / cozy** | Calm, low pressure, self-set goals | Fail states, timers, punishment | Medium | Pressure and punishment levels |
| **Accessibility-first** | Remapping, readable text, colour-independent cues, adjustable speed | Colour-only signals, tiny text, precision-timing gates | Short if blocked | Accessibility minimums (`game-ui-ux`) |
| **Lapsed returner** | Being reminded what they were doing | Remembering controls and goals unaided | Short | Re-entry after a break, recap |

## Picking a panel

Five personas by default: two **target**, one **adjacent**, one **outside**
(usually the ten-minute casual) and one **stress** chosen by genre:

| Genre | Stress persona |
|---|---|
| Strategy, roguelike, deckbuilder, economy, tower defense | Min-maxer |
| Platformer, action, shooter | Speedrunner or accessibility-first |
| RPG, adventure, metroidvania, open world | Completionist or explorer |
| Puzzle | Ten-minute casual (as stress) + genre veteran |
| Visual novel, narrative | Speedrunner (skips text) |
| Cozy, sim, crafting | Min-maxer (finds the grind) |

Name each persona (a first name and an archetype) so records read like a
panel, not a checklist, and keep the names across runs.
