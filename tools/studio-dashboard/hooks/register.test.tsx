import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'studio-dashboard',
  component: 'Pane',
  requestId: 'studio-dashboard',
  props: {
    title: 'Studio',
    isFocused: false,
    bodyColumns: 72,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const YAML = `schema_version: 1
project:
  stage: Pre-Production
  goal: hobby
engine:
  name: "Godot"
  version: "4.7.2"
`
const LEDGER = `- path: assets/art/hero.png
  origin: ai
  tool: openart (mcp)
  # asset-forge
- path: assets/sfx/coin.wav
  origin: code
  tool: asset-forge synth
  # asset-forge
`

function engine(on: any, files: Record<string, string>, reads: string[] = [], listing?: any[] | Record<string, any[]>,
  transcriptPath = '/home/.claude/projects/-game/s3.jsonl') {
  on('command.register', () => ({ value: { command: 'studio-dashboard' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.root', () => ({ value: '/game' }))
  on('session.info', () => ({ value: { transcriptPath } }))
  on('session.usage', () => ({
    value: {
      startedAt: 0, context: { tokens: 50_000, window: 200_000, percent: 25 }, cost: { usd: 1.5 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 38, resetsAt: new Date(1_700_000_000_000 + 72 * 60_000).toISOString() },
        { kind: 'seven_day', percentUsed: 12.5, resetsAt: new Date(1_700_000_000_000 + (3 * 24 + 4) * 3_600_000).toISOString() },
      ],
    },
  }))
  on('clock.now', () => ({ value: 1_700_000_000_000 }))
  on('fs.read', (_: any, e: any) => {
    reads.push(String(e.path))
    const rel = String(e.path).replace(/^\/(game|home\/me\/games\/Other)\//, '')
    if (rel in files) return { value: files[rel] }
    throw new Error('ENOENT')
  })
  on('fs.list', (_: any, e: any) => {
    const dir = String(e.path)
    // The home folder: two Claude config dirs (an account switch) and a folder that is not one.
    if (dir === '/home/me') {
      return { value: ['.claude', '.claude-work', '.claude.json', 'games'].map(name => ({
        name, kind: name.endsWith('.json') ? 'file' : 'dir', size: 0, mtimeMs: 0, isLink: false })) }
    }
    // `listing` keyed by folder lists those folders alone; an array lists every transcript folder.
    if (listing && !Array.isArray(listing)) {
      if (dir in listing) return { value: listing[dir] }
      throw new Error('ENOENT')
    }
    return { value: listing ?? ['s1.jsonl', 's2.jsonl', 's3.jsonl', 'memory'].map((name, i) => ({
      name, kind: name.endsWith('.jsonl') ? 'file' : 'dir', size: 1, mtimeMs: 1_699_000_000_000 + i, isLink: false,
    })) }
  })
  on('fs.write', (_: any, e: any) => {
    files[String(e.path).replace(/^\/game\//, '')] = String(e.text)
    return { value: undefined }
  })
  on('process.run', (_: any, e: any) => {
    const argv: string[] = e.argv
    if (argv[1] === 'ls-files') {
      return { value: { exitCode: 0, stderr: '', stdout: [
        'src/player.gd', 'src/world/map.gd', 'prototypes/v3/main.gd', 'design/gdd/combat.md',
        'design/gdd/gdd-cross-review-2026-11-23.md', 'docs/architecture/adr-0001-engine.md',
        'production/gate-checks/2026-12-11-experience-E1.md', 'assets/art/hero.png', 'assets/sfx/coin.wav',
        'production/qa/evidence/shot.png', 'tests/unit/combat/combat_test.gd',
        'production/milestones/t0-hypothesis-build.md',
      ].join('\n') } }
    }
    if (argv[1] === 'log') return { value: { exitCode: 0, stderr: '', stdout: 'docs: control manifest 2026-12-16\n' } }
    if (argv.includes(argv.find(a => a.length === 40) ?? '-')) {
      const dir = argv.at(-1)
      return { value: { exitCode: 0, stderr: '', stdout: dir === 'src' ? ' 2 files changed, 420 insertions(+)' : ' 1 file changed, 80 insertions(+)' } }
    }
    return { value: { exitCode: 0, stderr: '', stdout: ' 1 file changed, 5 insertions(+), 2 deletions(-)' } }
  })
  on('tool.call', () => ({ result: {} }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.delete', () => ({ value: undefined }))
  on('env.get', () => ({ value: '/home/me' }))
  on('fs.stat', (_: any, e: any) => {
    const p = String(e.path)
    if (p === '/game' || p === '/home/me/games/Other') return { value: { kind: 'dir', size: 0, mtimeMs: 0 } }
    if (p.endsWith('/project.yaml') && 'project.yaml' in files) return { value: { kind: 'file', size: 1, mtimeMs: 0 } }
    throw new Error('ENOENT')
  })
}

test('title, highlighted phase and counts come from the project', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'design/gdd/game-concept.md': '# Game Concept: Sands of Destiny\n', 'assets/provenance.yaml': LEDGER })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /Sands of Destiny/ }))?.text).toContain('Sands of Destiny')
  expect((await ui.find({ type: 'Text', text: / Pre-Prod / }))?.text).toBe(' Pre-Prod ')
  expect((await ui.find({ type: 'Text', text: /^420 lines/ }))?.text).toBe('420 lines · 2 files')
  expect((await ui.find({ type: 'Text', text: /^3 since/ }))?.text).toMatch(/^3 since 2023-11-/)
  // The cross-review is not a GDD; the evidence screenshot is not art.
  expect((await ui.find({ type: 'Text', text: /^1 AI of 2/ }))?.text).toBe('1 AI of 2 ledgered')
  await ui.unmount()
})

test('an unset stage is said, not guessed', async ($, on) => {
  engine(on, { 'project.yaml': 'schema_version: 1\n' })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /project.stage is not set/ }))?.text).toContain('not set')
  await ui.unmount()
})

test('the status line names the last MCP call and script', async ($, on) => {
  engine(on, { 'project.yaml': YAML })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'mcp__openart__openart_generate_image', prompt: 'hero' } as any)

  let ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /idle/ }))?.text).toContain('mcp openart › openart_generate_image')
  await ui.unmount()

  await $.tool.call({ tool: 'Bash', command: 'bash .claude/scripts/godot-verify.sh run tests/scenarios/a.json' } as any)
  ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /idle/ }))?.text).toContain('script godot-verify.sh run')
  await ui.unmount()
})

test('/studio-dashboard <folder> watches another project, /studio-dashboard here goes back', async ($, on) => {
  const read: string[] = []
  engine(on, { 'project.yaml': YAML }, read)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })

  const bad = await $.command.run({ command: 'studio-dashboard', args: '~/nowhere' } as any)
  expect((bad as any).text).toContain('Not a folder: /home/me/nowhere')

  const ok = await $.command.run({ command: 'studio-dashboard', args: '~/games/Other' } as any)
  expect((ok as any).text).toContain('now watches /home/me/games/Other')
  expect(read).toContain('/home/me/games/Other/project.yaml')

  let ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /^watching/ }))?.text).toBe('watching /home/me/games/Other')
  await ui.unmount()

  await $.command.run({ command: 'studio-dashboard', args: 'here' } as any)
  ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /^watching/ })).toBeFalsy()
  await ui.unmount()
})

test('the context bar writes its figures on the bar, split where the fill ends', async ($, on) => {
  engine(on, { 'project.yaml': YAML })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const row = await ui.find({ type: 'Text', text: /^context/ })
  // 72 columns less the 14-column label: 58 cells, a quarter of them filled.
  expect(row?.text).toBe(`context       ${'25% used · 150k of 200k left'.padStart(43).padEnd(58)}`)
  await ui.unmount()
})

test('the title sits centred in a framed banner', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'design/gdd/game-concept.md': '# Game Concept: Sands of Destiny\n' })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const banner = await ui.find({ key: 'title' })
  expect(banner?.props.justifyContent).toBe('center')
  expect(banner?.props.borderStyle).toBe('round')
  expect((await ui.find({ type: 'Text', text: /^✦ ── Sands of Destiny ── ✦$/ }))?.text).toBe('✦ ── Sands of Destiny ── ✦')
  await ui.unmount()
})

test('a short pane keeps the title: one centred line, no frame', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'design/gdd/game-concept.md': '# Game Concept: Sands of Destiny\n' })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  for (const bodyRows of [10, 6]) {
    const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, scroll: { offset: 0, bodyRows } }, surface: 'terminal' })
    const banner = await ui.find({ key: 'title' })
    expect(banner?.props.borderStyle).toBeUndefined()
    expect(banner?.props.flexShrink).toBe(0)
    expect((await ui.find({ type: 'Text', text: /^✦ Sands of Destiny ✦$/ }))?.text).toBe('✦ Sands of Destiny ✦')
    // The phase row and the status line stay too.
    expect(await ui.find({ type: 'Text', text: / Pre-Prod / })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /idle|thinking|●/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('the plan limits /status shows get bars of their own, with time to reset', async ($, on) => {
  engine(on, { 'project.yaml': YAML })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /^session limit/ }))?.text).toMatch(/38% used · resets in 1h 12m/)
  expect((await ui.find({ type: 'Text', text: /^weekly limit/ }))?.text).toMatch(/13% used · resets in 3d 4h/)
  await ui.unmount()
})

const ACTIVE = `<!-- CHECKPOINT -->
**Updated:** 2026-12-16
**Current task:** Build the T0 prototype (copy of v3). Week 1 of the milestone.
**Next step:** Decide Insight OQ 12 and 13; then storm and tarp
<!-- /CHECKPOINT -->

# Session State
`

test('the step row shows last, current and next from the checkpoint', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/session-state/active.md': ACTIVE })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // No Last step field: the newest commit's subject stands in. Each part is cut
  // to its first clause; the current step gets half the row.
  expect((await ui.find({ type: 'Text', text: /^✓ / }))?.text).toBe('✓ docs: control…')
  expect((await ui.find({ type: 'Text', text: /^● / }))?.text).toBe('● Build the T0 prototype')
  expect((await ui.find({ type: 'Text', text: /^Decide Insight/ }))?.text).toBe('Decide Insight…')
  // The row sits in a TASK group of its own.
  expect((await ui.find({ type: 'Text', text: /^TASK$/ }))?.text).toBe('TASK')
  // The hover cards hold the full, uncut text.
  expect((await ui.find({ type: 'Text', text: /^Build the T0 prototype \(copy/ }))?.text)
    .toBe('Build the T0 prototype (copy of v3). Week 1 of the milestone.')
  expect((await ui.find({ type: 'Text', text: /newest commit\)$/ }))?.text)
    .toBe('docs: control manifest 2026-12-16 (newest commit)')
  await ui.unmount()
})

test('without a checkpoint the step row says where it looks', async ($, on) => {
  engine(on, { 'project.yaml': YAML })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // A git repository with a commit still gives the last step.
  expect((await ui.find({ type: 'Text', text: /^✓ / }))?.text).toBe('✓ docs: control…')
  expect((await ui.find({ type: 'Text', text: /^● / }))?.text).toBe('● —')
  await ui.unmount()
})

// The test clock is 2023-11-14 22:13 UTC (a Tuesday): the week starts Monday 2023-11-13.
const MILESTONE = `# Milestone: T0 Hypothesis Build

> **Status**: Active
> **Decided**: 2023-11-10
`
const T = (iso: string) => `{"type":"user","timestamp":"${iso}"}\n`
const TRANSCRIPT =
  T('2023-11-10T09:00:00.000Z') + T('2023-11-10T09:12:00.000Z') +   // 12 min, before this week
  T('2023-11-14T10:00:00.000Z') + T('2023-11-14T10:05:00.000Z') + T('2023-11-14T10:10:00.000Z') + // 10 min
  T('2023-11-14T12:00:00.000Z') + T('2023-11-14T12:20:00.000Z')      // gaps over 15 min: idle
const LISTING = [{ name: 's9.jsonl', kind: 'file', size: TRANSCRIPT.length, mtimeMs: 1_700_000_000_000, isLink: false }]
const TPATH = '/home/.claude/projects/-game/s9.jsonl'

test('the hours row measures session time this week and since the milestone was decided', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': MILESTONE, [TPATH]: TRANSCRIPT }, [], LISTING)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /h this week/ }))?.text)
    .toBe(`${'hours'.padEnd(14)}0.2 h this week · 0.4 h since 2023-11-10`)
  await ui.unmount()
})

test('without an active milestone the hours row shows this week alone', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': MILESTONE.replace('Active', 'Done'), [TPATH]: TRANSCRIPT }, [], LISTING)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /h this week/ }))?.text).toBe(`${'hours'.padEnd(14)}0.2 h this week`)
  await ui.unmount()
})

const file = (name: string, text: string) => ({ name, kind: 'file', size: text.length, mtimeMs: 1_700_000_000_000, isLink: false })
const OLD = T('2023-11-14T08:00:00.000Z') + T('2023-11-14T08:15:00.000Z')                         // 15 min
const NEW = T('2023-11-14T10:00:00.000Z') + T('2023-11-14T10:10:00.000Z')                         // 10 min
const OLD_PATH = '/home/me/.claude/projects/-game/s1.jsonl'
const NEW_PATH = '/home/me/.claude-work/projects/-game/s2.jsonl'
const SWITCHED = {
  '/home/me/.claude/projects/-game': [file('s1.jsonl', OLD)],
  '/home/me/.claude-work/projects/-game': [file('s2.jsonl', NEW)],
}

test('after an account switch the hours count both config dirs and are written to the ledger', async ($, on) => {
  const files: Record<string, string> = { 'project.yaml': YAML, [OLD_PATH]: OLD, [NEW_PATH]: NEW }
  engine(on, files, [], SWITCHED, NEW_PATH)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /h this week/ }))?.text).toBe(`${'hours'.padEnd(14)}0.4 h this week`)
  expect((await ui.find({ type: 'Text', text: /^2 since/ }))?.text).toMatch(/^2 since/)
  await ui.unmount()
  expect(files['production/time-log.jsonl']).toBe(
    '{"session":"s1","day":"2023-11-14","minutes":15,"source":"claude-code"}\n' +
    '{"session":"s2","day":"2023-11-14","minutes":10,"source":"claude-code"}\n')
})

test('ledger rows outlive their transcripts, and hand-written rows count', async ($, on) => {
  const LOG = '{"session":"gone","day":"2023-11-13","minutes":30,"source":"claude-code"}\n' +
    '{"day":"2023-11-14","minutes":60,"source":"manual","note":"paper playtest"}\n' +
    '{"session":"s9","day":"2023-11-14","minutes":99,"source":"claude-code"}\n'   // re-measured: 10
  const files: Record<string, string> = { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': MILESTONE,
    'production/time-log.jsonl': LOG, [TPATH]: TRANSCRIPT }
  engine(on, files, [], LISTING)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // this week: 30 + 60 + 10 = 100 min; since 2023-11-10: + 12 = 112 min
  expect((await ui.find({ type: 'Text', text: /h this week/ }))?.text)
    .toBe(`${'hours'.padEnd(14)}1.7 h this week · 1.9 h since 2023-11-10`)
  await ui.unmount()
  expect(files['production/time-log.jsonl']).toContain('"session":"gone"')
  expect(files['production/time-log.jsonl']).toContain('"source":"manual"')
  expect(files['production/time-log.jsonl']).not.toContain('"minutes":99')
})

test('two sessions open at once are counted once', async ($, on) => {
  const A = T('2023-11-14T10:00:00.000Z') + T('2023-11-14T10:10:00.000Z')
  const B = T('2023-11-14T10:02:00.000Z') + T('2023-11-14T10:08:00.000Z')
  const files: Record<string, string> = { 'project.yaml': YAML, [OLD_PATH]: A, [NEW_PATH]: B }
  engine(on, files, [], {
    '/home/me/.claude/projects/-game': [file('s1.jsonl', A)],
    '/home/me/.claude-work/projects/-game': [file('s2.jsonl', B)],
  }, NEW_PATH)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /h this week/ }))?.text).toBe(`${'hours'.padEnd(14)}0.2 h this week`)
  await ui.unmount()
})

test('the scope row names the active milestone, its checklist and its target', async ($, on) => {
  const M = MILESTONE.replace('> **Decided**: 2023-11-10', '> **Decided**: 2023-11-10\n> **Target**: E3 done by 2024-02-22; verdict by 2024-02-28') +
    '\n## Tasks\n\n- [x] copy v3\n- [x] the storm\n  - [ ] a sub-task counts too\n- [ ] E3\n* [X] debrief\n'
  engine(on, { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': M, [TPATH]: TRANSCRIPT }, [], LISTING)
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /^scope/ }))?.text)
    .toBe(`${'scope'.padEnd(14)}T0 Hypothesis Build · 3/5 tasks · by 2024-02-22`)
  await ui.unmount()
})

test('without an active milestone there is no scope row', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': MILESTONE.replace('Active', 'Done') })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /^scope/ })).toBeUndefined()
  await ui.unmount()
})

test('the scene row shows previous, current and next scene from the checkpoint', async ($, on) => {
  const ACTIVE = `<!-- CHECKPOINT -->
**Updated:** 2023-11-14
**Last step:** done a thing
**Current task:** doing a thing
**Next step:** the next thing
**Previous scene:** —
**Current scene:** Opening: Qasr at dawn
**Next scene:** The River Road
<!-- /CHECKPOINT -->
`
  engine(on, { 'project.yaml': YAML, 'production/session-state/active.md': ACTIVE })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /^● Opening/ }))?.text).toBe('● Opening: Qasr at dawn')
  expect((await ui.find({ type: 'Text', text: /^The River Road$/ }))?.text).toBe('The River Road')
  await ui.unmount()
})

test('without scene fields there is no scene row', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/session-state/active.md': '<!-- CHECKPOINT -->\n**Current task:** x\n<!-- /CHECKPOINT -->\n' })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /^scene/ })).toBeUndefined()
  await ui.unmount()
})

const TODO_MILESTONE = (m: string) => m + `
## Tasks

**Weeks 1–2: copy v3**

- [x] Copy v3
- [ ] 4. Optional: the ruts line

**Week 7: bug fixes, panel, dry run**

- [ ] 6. Developer dry run with the T0 kit
- [ ] 7. Fix whatever the panel and the dry run find that blocks a session;
  week 7 is done when no blocking bug is left
  - [x] Dry run: the pack card
  - [ ] Dry run: the next round

**Before E3**

- [ ] Choose GEQ or PXI
`

test('the todo row names the next open task, skipping optional and current ones', async ($, on) => {
  const ACTIVE = '<!-- CHECKPOINT -->\n**Current task:** Week 7 task 6: the dry run\n<!-- /CHECKPOINT -->\n'
  engine(on, { 'project.yaml': YAML, 'production/session-state/active.md': ACTIVE,
    'production/milestones/t0-hypothesis-build.md': TODO_MILESTONE(MILESTONE) })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /^○ 7\./ }))?.text)
    .toBe('○ 7. Fix whatever the panel and the dry run find that blo…')   // cut to fit 72 columns
  // The hover card holds the full text, the group and the sub-items.
  expect(await ui.find({ type: 'Text', text: /week 7 is done when no blocking bug is left$/ })).toBeDefined()
  expect((await ui.find({ type: 'Text', text: /^Next task/ }))?.text).toBe('Next task · Week 7: bug fixes, panel, dry run')
  // Open sub-items are listed; done ones are only counted.
  expect(await ui.find({ type: 'Text', text: /Dry run: the pack card/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '  ○ Dry run: the next round' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '1 done here · 4 tasks open in T0 Hypothesis Build' })).toBeDefined()
  await ui.unmount()
})

test('without a current task the todo row takes the first open, non-optional task', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': TODO_MILESTONE(MILESTONE) })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /^○ / }))?.text).toBe('○ 6. Developer dry run with the T0 kit')
  await ui.unmount()
})

test('without an active milestone there is no todo row', async ($, on) => {
  engine(on, { 'project.yaml': YAML, 'production/milestones/t0-hypothesis-build.md': TODO_MILESTONE(MILESTONE).replace('Active', 'Done') })
  await $.session.start({ cwd: '/game', surface: 'terminal', isInteractive: true })
  await $.command.run({ command: 'studio-dashboard', args: 'refresh' } as any)

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /^todo/ })).toBeUndefined()
  await ui.unmount()
})
