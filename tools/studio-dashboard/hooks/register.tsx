import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Activity, Count, Running, Stats, Usage } from '../types'

// A dashboard pane for projects built with the super-gamedev-agent studio
// template. Everything it shows is read from the project itself (project.yaml,
// git, the files on disk) and from the session; a figure it cannot read says
// so instead of showing 0.

const PANE = 'studio-dashboard'
const PHASES = [
  'Concept', 'Systems Design', 'Technical Setup', 'Pre-Production', 'Production', 'Polish', 'Release',
] as const
const SHORT = ['Concept', 'Systems', 'Tech', 'Pre-Prod', 'Prod', 'Polish', 'Release'] as const
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
const CODE_EXT = /\.(gd|cs|cpp|cc|h|hpp|ts|tsx|js|mjs|gdshader|shader|hlsl|glsl|py|lua|go|rs)$/i
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg|aseprite|ase|psd|tga|bmp)$/i
const AUDIO_EXT = /\.(wav|ogg|mp3|flac|aiff?)$/i
const CODE_ROOTS: Record<string, string> = { godot: 'src', unity: 'Assets', unreal: 'Source', web: 'src' }

const stats = atom({ plugin: 'studio-dashboard', key: 'stats' } as const, null, { shape: 'stats-8' })
const usage = atom({ plugin: 'studio-dashboard', key: 'usage' } as const, null, { shape: 'usage-2' })
const activity = atom({ plugin: 'studio-dashboard', key: 'activity' } as const,
  { isBusy: false, skill: null, running: [], last: null } as Activity, { shape: 'activity-1' })
const target = atom({ plugin: 'studio-dashboard', key: 'target' } as const, null as string | null, { shape: 'target-1' })
const STORE_TARGET = 'target'

// ---------- reading the project ----------

/** The indented block under a top-level YAML key, or '' when absent. */
function yamlBlock(text: string, key: string): string {
  const m = text.match(new RegExp(`^${key}:[ \\t]*\\n((?:[ \\t]+.*(?:\\n|$)|[ \\t]*(?:\\n|$))*)`, 'm'))
  return m?.[1] ?? ''
}
function yamlField(block: string, key: string): string | null {
  const m = block.match(new RegExp(`^[ \\t]+${key}:[ \\t]*["']?([^"'#\\n]*?)["']?[ \\t]*(?:#.*)?$`, 'm'))
  const v = m?.[1]?.trim()
  return v ? v : null
}
function phaseIndex(stage: string | null): number {
  if (!stage) return -1
  const k = stage.toLowerCase().replace(/[^a-z]/g, '')
  const alias: Record<string, number> = {
    concept: 0, systemsdesign: 1, systemdesign: 1, technicalsetup: 2, techsetup: 2,
    preproduction: 3, production: 4, polish: 5, release: 6,
  }
  return alias[k] ?? -1
}
function shortstat(out: string) {
  const num = (re: RegExp) => Number(out.match(re)?.[1] ?? 0)
  return { files: num(/(\d+) files? changed/), added: num(/(\d+) insertions?/), removed: num(/(\d+) deletions?/) }
}
const n = (v: number): Count => ({ n: v })

// ---------- session time ----------

const DAY_MS = 86_400_000
const IDLE_MS = 15 * 60_000
const CHUNK = 4 * 1024 * 1024
const STAMP = /"timestamp":"(\d{4}-\d\d-\d\dT[\d:.]+Z)"/g
// Per transcript: how far it has been read, the partial last line, and the event
// times (ms) seen since `from`. Transcripts only grow, so each refresh reads only
// the new bytes. Module state: a reload starts over.
const seen = new Map<string, { from: number; off: number; carry: string; stamps: number[] }>()

async function sessionStamps($: any, files: { path: string; size: number; mtimeMs: number }[], from: number): Promise<number[]> {
  const out: number[] = []
  for (const f of files) {
    if (f.mtimeMs < from) continue
    let c = seen.get(f.path)
    if (!c || c.from > from || f.size < c.off) {
      c = { from, off: 0, carry: '', stamps: [] }
      seen.set(f.path, c)
    }
    while (c.off < f.size) {
      const length = Math.min(CHUNK, f.size - c.off)
      const text = c.carry + String(await $.fs.read(f.path, { offset: c.off, length }))
      c.off += length
      const cut = text.lastIndexOf('\n') + 1
      c.carry = text.slice(cut)
      for (const m of text.slice(0, cut).matchAll(STAMP)) {
        const t = Date.parse(m[1] ?? '')
        if (t >= from) c.stamps.push(t)
      }
    }
    out.push(...c.stamps)
  }
  return out
}

const toHours = (ms: number) => Math.round(ms / 360_000) / 10

// ---------- the time ledger ----------
//
// production/time-log.jsonl keeps one row per session and UTC day:
//   {"session":"<transcript id>","day":"2026-12-16","minutes":42.5,"source":"claude-code"}
// Each refresh re-measures the transcripts it can still see and replaces their rows,
// so a measurement is never counted twice; a row whose transcript is gone (another
// account's config dir, another machine, Claude Code's 30-day cleanup) stays as it was
// last measured. A row without a session (e.g. "source":"manual") is the person's own
// and is never rewritten. Hours are summed from the ledger.
const LEDGER = 'production/time-log.jsonl'
type LedgerRow = { session?: string; day: string; minutes: number; source?: string; [k: string]: unknown }

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10)

/**
 * Active minutes per session and UTC day, from one timeline of every session's stamps:
 * each gap of IDLE_MS or less counts once, for the session and day of the stamp that
 * ends it, so two sessions open at once are not counted twice.
 */
function minutesBySession(stamps: Map<string, number[]>, from: number): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>()
  const line: [number, string][] = []
  for (const [session, ts] of stamps) {
    out.set(session, new Map())
    for (const t of ts) if (t >= from) line.push([t, session])
  }
  line.sort((x, y) => x[0] - y[0])
  for (let i = 1; i < line.length; i += 1) {
    const [t, session] = line[i]!
    const gap = t - line[i - 1]![0]
    if (gap > IDLE_MS) continue
    const days = out.get(session)!
    days.set(dayOf(t), (days.get(dayOf(t)) ?? 0) + gap / 60_000)
  }
  return out
}

function parseLedger(text: string | null): LedgerRow[] {
  const rows: LedgerRow[] = []
  for (const line of (text ?? '').split('\n')) {
    if (!line.trim()) continue
    try {
      const r = JSON.parse(line)
      if (r && typeof r.day === 'string' && Number.isFinite(Number(r.minutes))) rows.push({ ...r, minutes: Number(r.minutes) })
    } catch { /* a line that is not a row is dropped on the next write */ }
  }
  return rows
}

/** The ledger with each measured (session, day) replaced; rows for days before `from` kept. */
function mergeLedger(rows: LedgerRow[], measured: Map<string, Map<string, number>>, from: string): LedgerRow[] {
  const keep = rows.filter(r => !(r.session && measured.has(r.session) && r.day >= from))
  for (const [session, days] of measured) {
    for (const [day, minutes] of days) {
      if (day >= from && minutes > 0) keep.push({ session, day, minutes: Math.round(minutes * 10) / 10, source: 'claude-code' })
    }
  }
  return keep.sort((a, b) => a.day.localeCompare(b.day) || String(a.session ?? '').localeCompare(String(b.session ?? '')))
}

const formatLedger = (rows: LedgerRow[]) => rows.map(r => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : '')

/** Minutes in the ledger from `from` (a YYYY-MM-DD day) on. */
const ledgerMinutes = (rows: LedgerRow[], from: string) =>
  rows.filter(r => r.day >= from).reduce((sum, r) => sum + r.minutes, 0)

/**
 * The next task in a milestone's checklist: the first open top-level "- [ ]" item,
 * skipping items that start "Optional" and the one `current` (the checkpoint's
 * Current task) names as "task N" (under a group naming "week W", when it says one).
 * Continuation lines are joined; indented "- [ ]" lines are its sub-items; the group
 * is the nearest bold line or heading above it.
 */
function nextTask(text: string, current: string | null): Stats['todo'] {
  type Item = { text: string; group: string | null; done: boolean; subs: { text: string; done: boolean }[] }
  const items: Item[] = []
  let group: string | null = null
  let item: Item | null = null
  for (const line of text.split('\n')) {
    const head = line.match(/^\*\*(.+?)\*\*\s*$/) ?? line.match(/^#{2,}\s+(.+?)\s*$/)
    const top = line.match(/^[-*][ \t]+\[([ xX])\][ \t]+(.*)$/)
    const sub = line.match(/^[ \t]+[-*][ \t]+\[([ xX])\][ \t]+(.*)$/)
    if (head) { group = head[1]!.replace(/:$/, '').trim(); item = null }
    else if (top) { item = { text: top[2]!.trim(), group, done: top[1] !== ' ', subs: [] }; items.push(item) }
    else if (sub && item) item.subs.push({ text: sub[2]!.trim(), done: sub[1] !== ' ' })
    else if (item && /^[ \t]+\S/.test(line) && item.subs.length === 0) item.text += ` ${line.trim()}`
    else if (!line.trim()) item = item && item.subs.length ? item : null
  }
  const open = items.filter(i => !i.done)
  const n = current?.match(/\btask\s+(\d+)/i)?.[1]
  const w = current?.match(/\bweek\s+(\d+)/i)?.[1]
  const isCurrent = (i: Item) => !!n && new RegExp(`^${n}\\.\\s`).test(i.text) &&
    (!w || new RegExp(`\\b${w}\\b`).test(i.group ?? ''))
  const pick = open.find(i => !/^(\d+\.\s*)?Optional\b/i.test(i.text) && !isCurrent(i))
  return pick ? { text: pick.text, group: pick.group, subs: pick.subs, open: open.length } : null
}

async function readStats($: any): Promise<Stats> {
  const notes: string[] = []
  const own: string = await $.session.root()
  const watched = await read($, target)
  const root: string = watched ?? own
  if (watched) {
    try { await $.fs.stat(watched) } catch { notes.push(`folder not found: ${watched} (/studio-dashboard here to go back)`) }
  }
  const readText = async (p: string) => { try { return await $.fs.read(`${root}/${p}`) as string } catch { return null } }

  // Title and phase from project.yaml, the template's source of truth.
  const yaml = await readText('project.yaml')
  const project = yaml ? yamlBlock(yaml, 'project') : ''
  const engineBlock = yaml ? yamlBlock(yaml, 'engine') : ''
  const stage = yaml ? yamlField(project, 'stage') : null
  const engine = yaml ? yamlField(engineBlock, 'name') : null
  if (!yaml) notes.push('no project.yaml here')
  else if (!stage) notes.push('project.stage is not set (/start or /project-stage-detect)')
  else if (phaseIndex(stage) < 0) notes.push(`unknown stage "${stage}"`)

  let title = yaml ? yamlField(project, 'name') : null
  let titleFrom = 'project.yaml'
  if (!title) {
    for (const [p, re] of [
      ['design/gdd/game-concept.md', /^#\s+(?:Game Concept:\s*)?(.+)$/m],
      ['design/game-brief.md', /^#\s+(?:Game Brief:\s*)?(.+)$/m],
    ] as const) {
      const t = await readText(p)
      const m = t?.match(re)
      if (m?.[1]) { title = m[1].trim(); titleFrom = p; break }
    }
  }
  if (!title) { title = root.split('/').filter(Boolean).at(-1) ?? root; titleFrom = 'folder name' }

  const codeRoot = (yaml && yamlField(engineBlock, 'code_root'))
    ?? CODE_ROOTS[(engine ?? '').toLowerCase()] ?? 'src'

  // Sessions: one transcript per session in this project's folder, in every Claude
  // config dir on this machine (~/.claude, and each ~/.claude-* a CLAUDE_CONFIG_DIR
  // names, e.g. after an account switch), plus the session's own wherever it is.
  let sessions: Count = { na: 'transcripts not found' }
  let firstSessionAt: number | null = null
  let transcripts: { path: string; size: number; mtimeMs: number }[] = []
  try {
    // <config dir>/projects/<the folder's path, every other character a dash>/
    const slug = root.replace(/[^A-Za-z0-9]/g, '-')
    const { transcriptPath } = await $.session.info()
    const configs = new Set<string>()
    if (transcriptPath) {
      const projects = transcriptPath.slice(0, transcriptPath.lastIndexOf('/', transcriptPath.lastIndexOf('/') - 1))
      configs.add(projects.slice(0, projects.lastIndexOf('/')))
    }
    const home: string = (await $.env.get('HOME')) ?? ''
    if (home) {
      try {
        for (const f of await $.fs.list(home)) {
          if (f.kind === 'dir' && /^\.claude(-[\w.-]+)?$/.test(f.name)) configs.add(`${home}/${f.name}`)
        }
      } catch { /* the home folder is not listable: the session's own dir only */ }
    }
    const byName = new Map<string, { path: string; size: number; mtimeMs: number }>()
    let found = false
    for (const cfg of configs) {
      const dir = `${cfg}/projects/${slug}`
      let runs: any[]
      try { runs = await $.fs.list(dir) } catch { continue }
      found = true
      for (const f of runs) {
        if (f.kind !== 'file' || !f.name.endsWith('.jsonl')) continue
        const prev = byName.get(f.name)
        if (!prev || Number(f.size) > prev.size) {
          byName.set(f.name, { path: `${dir}/${f.name}`, size: Number(f.size) || 0, mtimeMs: Number(f.mtimeMs) || 0 })
        }
      }
    }
    if (!found) throw new Error('none')
    transcripts = [...byName.values()]
    sessions = n(transcripts.length)
    const times = transcripts.map(f => f.mtimeMs).filter(t => t > 0)
    firstSessionAt = times.length ? Math.min(...times) : null
  } catch { notes.push('could not list session transcripts') }

  // Files: what git tracks, bucketed once.
  const na = (why: string): Count => ({ na: why })
  let files: string[] | null = null
  try {
    const r = await $.process.run(['git', 'ls-files'], { cwd: root })
    if (r.exitCode === 0) files = r.stdout.split('\n').filter(Boolean)
    else notes.push('not a git repository: file counts unavailable')
  } catch { notes.push('git is not available: file counts unavailable') }

  const count = (pred: (f: string) => boolean): Count => (files ? n(files.filter(pred).length) : na('no git'))
  const under = (f: string, dir: string) => f === dir || f.startsWith(dir.endsWith('/') ? dir : `${dir}/`)
  const isArtPlace = (f: string) => !/^(production|tests|docs|site|studio-tests|\.claude|\.github|vault)\//.test(f)
    && !/(^|\/)(evidence|screenshots|\.godot)\//.test(f)

  const lines = async (dir: string): Promise<Count> => {
    if (!files) return na('no git')
    if (!files.some(f => under(f, dir))) return n(0)
    const r = await $.process.run(['git', 'diff', '--shortstat', EMPTY_TREE, 'HEAD', '--', dir], { cwd: root })
    return r.exitCode === 0 ? n(shortstat(r.stdout).added) : na('no commits yet')
  }

  let uncommitted: Stats['uncommitted'] = null
  if (files) {
    try {
      const r = await $.process.run(['git', 'diff', '--shortstat', 'HEAD'], { cwd: root })
      if (r.exitCode === 0) uncommitted = shortstat(r.stdout)
    } catch { /* shown as absent */ }
  }

  // Steps: the session checkpoint block in production/session-state/active.md
  // (**Last step:**, **Current task:**, **Next step:**). Without a Last step
  // field, the newest commit's subject stands in for it.
  let steps: Stats['steps'] = null
  const active = await readText('production/session-state/active.md')
  const block = active?.match(/<!--\s*CHECKPOINT\s*-->([\s\S]*?)<!--\s*\/CHECKPOINT\s*-->/)?.[1] ?? null
  const field = (name: string): string | null =>
    block?.match(new RegExp(`^\\*\\*${name}:\\*\\*[ \\t]*(.+)$`, 'mi'))?.[1]?.trim() || null
  let last = field('Last step')
  let lastFrom: 'checkpoint' | 'commit' | null = last ? 'checkpoint' : null
  if (!last && files) {
    try {
      const r = await $.process.run(['git', 'log', '-1', '--format=%s'], { cwd: root })
      if (r.exitCode === 0 && r.stdout.trim()) { last = r.stdout.trim(); lastFrom = 'commit' }
    } catch { /* no commit to fall back on */ }
  }
  if (block || last) {
    steps = { last, lastFrom, current: field('Current task'), next: field('Next step'), updated: field('Updated') }
  }
  // Scene: where the content being built sits in the story, from the same checkpoint
  // (**Previous scene:**, **Current scene:**, **Next scene:**); null when none is set.
  const scene: Stats['scene'] = block && (field('Previous scene') || field('Current scene') || field('Next scene'))
    ? { prev: field('Previous scene'), current: field('Current scene'), next: field('Next scene') }
    : null

  // Scope: the active milestone (production/milestones/*.md with "> **Status**: Active"):
  // its title, its checklist ("- [x]" done of all "- [ ]" / "- [x]" items) and the first
  // date of its "> **Target**:" line. The hours row counts from its "> **Decided**:" date.
  let scope: Stats['scope'] = null
  let todo: Stats['todo'] = null
  let since: string | null = null
  for (const f of (files ?? []).filter(f => /^production\/milestones\/[^/]+\.md$/.test(f)).sort()) {
    const text = await readText(f)
    if (!text || !/^>\s*\*\*Status\*\*:\s*Active\b/mi.test(text)) continue
    const boxes = [...text.matchAll(/^[ \t]*[-*][ \t]+\[([ xX])\]/gm)]
    scope = {
      title: text.match(/^#\s+(?:Milestone:\s*)?(.+)$/m)?.[1]?.trim() ?? f,
      file: f,
      done: boxes.filter(m => m[1] !== ' ').length,
      total: boxes.length,
      target: text.match(/^>\s*\*\*Target\*\*:[^\n]*?(\d{4}-\d{2}-\d{2})/mi)?.[1] ?? null,
    }
    since = text.match(/^>\s*\*\*Decided\*\*:\s*(\d{4}-\d{2}-\d{2})/mi)?.[1] ?? null
    todo = nextTask(text, field('Current task'))
    break
  }

  // Hours: active session time (gaps over IDLE_MS count as idle), kept in the ledger
  // (LEDGER above) and summed from it: this week (Monday to Sunday, UTC) and since the
  // active milestone's Decided date (production/milestones/*.md, "> **Status**: Active").
  // It sees time in Claude Code sessions, plus any rows the person adds by hand.
  let hours: Stats['hours'] = null
  try {
    const now: number = await $.clock.now()
    const dayStart = Math.floor(now / DAY_MS) * DAY_MS
    const weekStart = dayStart - ((new Date(now).getUTCDay() + 6) % 7) * DAY_MS
    const sinceMs = since ? Date.parse(`${since}T00:00:00Z`) : null
    const from = Math.min(weekStart, sinceMs ?? weekStart)
    await sessionStamps($, transcripts, from)   // fills `seen`, one entry per transcript
    const byFile = new Map<string, number[]>()
    for (const f of transcripts) {
      const own = seen.get(f.path)
      if (f.mtimeMs >= from && own) byFile.set(f.path.slice(f.path.lastIndexOf('/') + 1, -'.jsonl'.length), own.stamps)
    }
    const measured = minutesBySession(byFile, from)
    const oldText = await readText(LEDGER)
    const rows = mergeLedger(parseLedger(oldText), measured, dayOf(from))
    const newText = formatLedger(rows)
    if (newText !== (oldText ?? '') && (oldText !== null || rows.length > 0)) {
      try { await $.fs.write(`${root}/${LEDGER}`, newText) } catch { notes.push(`could not write ${LEDGER}`) }
    }
    hours = {
      week: toHours(ledgerMinutes(rows, dayOf(weekStart)) * 60_000),
      total: since === null ? null : toHours(ledgerMinutes(rows, since) * 60_000),
      since,
    }
  } catch (err) { notes.push(`could not measure session time: ${String(err)}`) }

  // Generated assets: the asset-forge ledger, one "- path:" entry per file.
  let ledgerEntries: Count = n(0)
  let aiAssets: Count = n(0)
  const byToolMap = new Map<string, number>()
  const ledger = await readText('assets/provenance.yaml')
  if (ledger) {
    const blocks = ledger.split(/^- path:/m).slice(1)
    ledgerEntries = n(blocks.length)
    let ai = 0
    for (const b of blocks) {
      if (/^\s+origin:\s*ai\b/m.test(b)) ai += 1
      const tool = b.match(/^\s+tool:\s*"?([A-Za-z0-9_-]+)/m)?.[1] ?? 'other'
      byToolMap.set(tool, (byToolMap.get(tool) ?? 0) + 1)
    }
    aiAssets = n(ai)
  }

  return {
    at: await $.clock.now(),
    root, isTarget: watched !== null && watched !== own,
    title, titleFrom, stage, phase: phaseIndex(stage), engine, codeRoot,
    sessions, firstSessionAt,
    codeFiles: count(f => under(f, codeRoot) && CODE_EXT.test(f)),
    codeLines: await lines(codeRoot),
    protoFiles: count(f => under(f, 'prototypes') && CODE_EXT.test(f)),
    protoLines: await lines('prototypes'),
    uncommitted,
    gdds: count(f => /^design\/gdd\/[^/]+\.md$/.test(f) && !/cross-review|systems-index/.test(f)),
    adrs: count(f => under(f, 'docs/architecture') && /adr[-_]?\d/i.test(f)),
    gateChecks: count(f => under(f, 'production/gate-checks') && f.endsWith('.md')),
    playtests: count(f => under(f, 'production/qa/playtests') && f.endsWith('.md')),
    mdDocs: count(f => /^(design|docs|production)\//.test(f) && f.endsWith('.md')),
    images: count(f => IMAGE_EXT.test(f) && isArtPlace(f)),
    audio: count(f => AUDIO_EXT.test(f) && isArtPlace(f)),
    ledgerEntries, aiAssets,
    byTool: [...byToolMap].map(([tool, v]) => ({ tool, n: v })).sort((a, b) => b.n - a.n),
    tests: count(f => /^(tests|Assets\/Tests)\//.test(f) && CODE_EXT.test(f)),
    scenarios: count(f => /^tests\/scenarios\/.+\.json$/.test(f)),
    steps,
    scene,
    todo,
    scope,
    hours,
    notes,
  }
}

async function readUsage($: any): Promise<Usage> {
  const u = await $.session.usage()
  return {
    tokens: u.context.tokens ?? null,
    window: u.context.window,
    percent: u.context.percent ?? null,
    usd: u.cost?.usd ?? null,
    startedAt: u.startedAt,
    limits: (u.rateLimits ?? []).map((r: any) => {
      const at = r.resetsAt ? Date.parse(r.resetsAt) : NaN
      return { kind: String(r.kind), percent: Number(r.percentUsed), resetsAt: Number.isFinite(at) ? at : null }
    }),
  }
}

const LIMIT_LABEL: Record<string, string> = {
  five_hour: 'session limit', seven_day: 'weekly limit', spend_limit: 'spend limit',
}
/** "in 1h 12m", "in 3d 4h": a reset time that needs no time zone. */
function resetsIn(at: number | null, now: number): string {
  if (at === null) return ''
  const m = Math.max(0, Math.round((at - now) / 60_000))
  if (m < 60) return `resets in ${m}m`
  if (m < 48 * 60) return `resets in ${Math.floor(m / 60)}h ${m % 60}m`
  return `resets in ${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
}

async function refresh($: any) {
  try {
    const s = await readStats($)
    await update($, stats, () => s)
  } catch (err) {
    $.ui.log(`studio-dashboard: could not read the project: ${String(err)}`, { to: 'debug' })
  }
  try {
    const u = await readUsage($)
    await update($, usage, () => u)
  } catch { /* the pane says the figure is unavailable */ }
}

// ---------- naming what runs ----------

function describe(e: any): Pick<Running, 'kind' | 'label'> {
  const tool: string = e.tool
  if (tool === 'Skill') return { kind: 'skill', label: String(e.skill ?? e.command ?? 'skill') }
  if (tool.startsWith('mcp__')) {
    const [, server = '', name = ''] = tool.split('__')
    return { kind: 'mcp', label: `${server.replace(/^claude_ai_/, '')} › ${name}` }
  }
  if (tool === 'Bash') {
    const cmd = String(e.command ?? '')
    const script = cmd.match(/\.claude\/scripts\/([\w.-]+)(?:\s+([\w-]+))?/)
      ?? cmd.match(/(?:^|\s)(?:bash|sh|python3?|node|godot)\s+(?:-\S+\s+)*([\w./-]+\.(?:sh|py|js|gd))(?:\s+([\w-]+))?/)
    if (script?.[1]) return { kind: 'script', label: [script[1].split('/').at(-1), script[2]].filter(Boolean).join(' ') }
    return { kind: 'shell', label: cmd.replace(/\s+/g, ' ').slice(0, 60) }
  }
  if (tool === 'Agent' || tool === 'Task') {
    return { kind: 'agent', label: `${e.subagent_type ?? 'agent'}: ${String(e.description ?? '').slice(0, 40)}` }
  }
  const file = typeof e.file_path === 'string' ? ` ${e.file_path.split('/').at(-1)}` : ''
  return { kind: 'tool', label: `${tool}${file}` }
}

// ---------- drawing ----------

function fmt(c: Count): string {
  return 'n' in c ? c.n.toLocaleString('en-US') : `n/a (${c.na})`
}
function k(v: number): string {
  return v >= 1000 ? `${(v / 1000).toFixed(v >= 100_000 ? 0 : 1)}k` : String(v)
}
function ago(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
}
function day(ms: number | null): string {
  return ms === null ? '?' : new Date(ms).toISOString().slice(0, 10)
}

const KIND_COLOR: Record<Running['kind'], string> = {
  skill: 'claude', mcp: 'suggestion', script: 'warning', shell: 'subtle', agent: 'merged', tool: 'subtle',
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({
      name: 'studio-dashboard',
      description: 'Open the studio dashboard: /studio-dashboard [<project folder> | here | refresh]',
      argumentHint: '[<project folder> | here | refresh]',
    } as any)
    const saved = await $.store.get(STORE_TARGET)
    await update($, target, () => (typeof saved === 'string' && saved !== '' ? saved : null))
    await update($, activity, () => ({ isBusy: false, skill: null, running: [], last: null }))
    void refresh($)
    void $.ui.open({ id: PANE, title: 'Studio' })
    return started
  })

  on('command.run', { command: 'studio-dashboard' }, async ($, e) => {
    const arg = String((e as any).args ?? '').trim()
    let text = 'Dashboard opened.'
    if (arg === 'refresh') {
      text = 'Dashboard refreshed.'
    } else if (arg === 'here' || arg === 'reset') {
      await update($, target, () => null)
      await $.store.delete(STORE_TARGET)
      text = `Dashboard now watches this session's project: ${await $.session.root()}`
    } else if (arg !== '') {
      const home = (await $.env.get('HOME')) ?? ''
      const raw = arg.replace(/^~(?=\/|$)/, home).replace(/\/+$/, '')
      const path = raw.startsWith('/') ? raw : `${await $.session.root()}/${raw}`
      let kind = 'missing'
      try { kind = (await $.fs.stat(path)).kind } catch { /* stays missing */ }
      if (kind !== 'dir') return { text: `Not a folder: ${path}. Usage: /studio-dashboard [<project folder> | here | refresh]` }
      let hasYaml = true
      try { await $.fs.stat(`${path}/project.yaml`) } catch { hasYaml = false }
      await update($, target, () => path)
      await $.store.set(STORE_TARGET, path)
      text = `Dashboard now watches ${path}${hasYaml ? '' : ' (no project.yaml there: phase and title will be limited)'}. /studio-dashboard here goes back.`
    }
    await $.ui.open({ id: PANE, title: 'Studio' })
    await refresh($)
    return { text }
  }).catch(() => ({ text: 'The studio dashboard could not open; see claude --debug.' }))

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await update($, activity, a => ({ ...a, isBusy: true }))
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if ((e as any).agentId === undefined) {
      await update($, activity, a => ({ ...a, isBusy: false, skill: null, running: [] }))
      void refresh($)
    }
    return done
  })

  on('skill.prompt', async ($, e, next) => {
    await update($, activity, a => ({ ...a, skill: e.skill }))
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const what = describe(e)
    const id = String((e as any).tool_use_id ?? `${what.label}-${await $.clock.now()}`)
    const startedAt = await $.clock.now()
    await update($, activity, a => ({
      ...a,
      skill: what.kind === 'skill' ? what.label : a.skill,
      running: [...a.running, { id, ...what, startedAt }].slice(-20),
    }))
    try {
      return await next(e)
    } finally {
      const end = await $.clock.now()
      await update($, activity, a => ({
        ...a,
        running: a.running.filter(r => r.id !== id),
        last: { ...what, ms: end - startedAt, at: end },
      }))
      // The context fill moves with every result; reading it is free.
      void readUsage($).then(u => update($, usage, () => u)).catch(() => undefined)
    }
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const s = await read($, stats)
    const u = await read($, usage)
    const act = await read($, activity)
    const now = await $.clock.now()
    const cols = Math.max(24, (e.props as any)?.bodyColumns ?? e.viewport?.columns ?? 40)
    // The rows the pane really gives the body; the tree is never taller, so
    // nothing is squeezed. Below these heights the header gets more compact.
    const rows = Math.max(4, (e.props as any)?.scroll?.bodyRows ?? (e.viewport?.rows ?? 32) - 1)
    const isFramed = rows >= 18 // title in its rounded frame (3 rows)
    const hasSubtitle = rows >= 12 // engine · stage (and the watched folder)
    const labelW = 14
    const Row = ({ label, value, dim }: { label: string; value: string; dim?: boolean }) => (
      <Text wrap="truncate-end">
        <Text dimColor>{label.padEnd(labelW)}</Text>
        <Text dimColor={dim}>{value}</Text>
      </Text>
    )
    // A bar of background-coloured cells with its figures written on top,
    // centred; each cell takes the colour of the part (used or free) it sits in.
    const Bar = ({ name, percent, long, short }: { name: string; percent: number; long: string; short: string }) => {
      const width = Math.max(10, cols - labelW)
      const used = Math.min(width, Math.max(0, Math.round((percent / 100) * width)))
      const label = ` ${Math.round(percent)}% used${long ? ` · ${long}` : ''} `
      const fit = label.length <= width ? label : ` ${Math.round(percent)}%${short ? ` · ${short}` : ''} `.slice(0, width)
      const start = Math.max(0, Math.floor((width - fit.length) / 2))
      const cells = ' '.repeat(start) + fit + ' '.repeat(Math.max(0, width - start - fit.length))
      const fill = percent >= 85 ? 'error' : percent >= 60 ? 'warning' : 'success'
      return (
        <Text wrap="truncate-end">
          <Text dimColor>{name.padEnd(labelW)}</Text>
          {used > 0 && <Text bold backgroundColor={fill} color="inverseText">{cells.slice(0, used)}</Text>}
          {used < width && <Text backgroundColor="inactive" color="inverseText">{cells.slice(used)}</Text>}
        </Text>
      )
    }
    const Section = ({ name }: { name: string }) => (
      <Text bold color="subtle">{name.toUpperCase()}</Text>
    )

    // Phase row: full names when wide, numbers with the current one named when narrow.
    const phase = s?.phase ?? -1
    const wide = SHORT.join(' › ').length <= cols
    const phaseRow = (
      <Box flexDirection="row" flexWrap="wrap">
        {PHASES.flatMap((p, i) => {
          const isNow = i === phase
          const text = wide || isNow ? (wide ? SHORT[i] : `${i + 1} ${p}`) : String(i + 1)
          const chip = isNow
            ? <Text bold backgroundColor="success" color="inverseText">{` ${text} `}</Text>
            : <Text dimColor={i > phase} color={i < phase ? 'success' : undefined}>{text}</Text>
          return i === 0 ? [chip] : [<Text dimColor>{wide ? ' › ' : ' '}</Text>, chip]
        })}
      </Box>
    )

    // Step row: last › current › next, each cut to its first clause so all three fit.
    const st = s?.steps ?? null
    const clause = (t: string | null) =>
      t ? (t.split(/(?<=[.;])\s|\s—\s|\s\(/)[0] ?? t).replace(/[.;:]$/, '').trim() : '—'
    // The current step gets half the width, the last and next a quarter each.
    const side = Math.max(8, Math.floor((cols - 10) / 4))
    const mid = Math.max(8, cols - 10 - 2 * side)
    const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t)
    // Each step is a hover target: the pointer on it underlines it and opens a
    // card under the row with the full text (the row itself is cut to fit). The
    // card opens in the flow, below the row, so the row under the pointer stays
    // put; an absolute card would paint over the stats with no background.
    const parts = st ? ([
      ['last', 'Last step', st.lastFrom === 'commit' ? `${st.last ?? '—'} (newest commit)` : st.last, `✓ ${cut(clause(st.last), side)}`, { dimColor: true }],
      ['current', 'Current task', st.current, `● ${cut(clause(st.current), mid)}`, { bold: true, color: 'claude' }],
      ['next', 'Next step', st.next, cut(clause(st.next), side), {}],
    ] as const) : []
    const stepRow = st
      ? <Box flexDirection="column">
          <Box flexDirection="row">
          {parts.flatMap(([id, , , shown, style], i) => {
            const chip = <Text {...style} hover={{ scope: `studio-step-${id}`, underline: true, dimColor: false }}>{shown}</Text>
            return i === 0 ? [chip] : [<Text dimColor>{' › '}</Text>, chip]
          })}
          </Box>
          {parts.map(([id, label, full]) => (
            <Box width={cols} display="none"
              hover={{ scope: `studio-step-${id}`, display: 'flex' }}
              borderStyle="round" borderColor="claude" paddingX={1} flexDirection="column">
              <Text bold color="claude">{label}{st.updated ? <Text dimColor> · checkpoint {st.updated}</Text> : null}</Text>
              <Text wrap="wrap">{full ?? '—'}</Text>
            </Box>
          ))}
        </Box>
      : <Text dimColor italic wrap="truncate-end">no checkpoint: production/session-state/active.md</Text>

    // Todo row: the next open task in the active milestone's checklist, cut to its
    // first clause; a hover target opening its full text, group and open sub-items
    // under the row, like the step row. Done sub-items are only counted: they are a
    // log of work already done, not what is left.
    const td = s?.todo ?? null
    const plain = (t: string) => t.replace(/\*\*|`/g, '')
    // A task's number ("7. ") is kept ahead of its first clause, not taken for a sentence end.
    const numbered = (t: string) => {
      const m = t.match(/^(\d+\.\s+)([\s\S]*)$/)
      return m ? `${m[1]}${clause(m[2]!)}` : clause(t)
    }
    const todoRow = td
      ? <Box flexDirection="column">
          <Box flexDirection="row">
            <Text dimColor>{'todo'.padEnd(labelW)}</Text>
            <Text hover={{ scope: 'studio-todo', underline: true }}>
              {`○ ${cut(numbered(plain(td.text)), Math.max(8, cols - labelW - 2))}`}
            </Text>
          </Box>
          <Box width={cols} display="none"
            hover={{ scope: 'studio-todo', display: 'flex' }}
            borderStyle="round" borderColor="claude" paddingX={1} flexDirection="column">
            <Text bold color="claude">Next task{td.group ? <Text dimColor> · {plain(td.group)}</Text> : null}</Text>
            <Text wrap="wrap">{plain(td.text)}</Text>
            {td.subs.filter(x => !x.done).map(x => (
              <Text wrap="wrap">{`  ○ ${plain(x.text)}`}</Text>
            ))}
            <Text dimColor wrap="truncate-end">{[
              td.subs.some(x => x.done) ? `${td.subs.filter(x => x.done).length} done here` : null,
              `${td.open} tasks open${s?.scope ? ` in ${s.scope.title}` : ''}`,
            ].filter(Boolean).join(' · ')}</Text>
          </Box>
        </Box>
      : null

    // Scene row: previous › current › next beat of the story being built (checkpoint
    // fields), laid out like the step row: the current beat bold with half the width,
    // each part a hover target opening its full text under the row.
    const sc = s?.scene ?? null
    const sceneW = Math.max(8, cols - labelW)
    const sSide = Math.max(6, Math.floor((sceneW - 8) / 4))
    const sMid = Math.max(6, sceneW - 8 - 2 * sSide)
    const sceneParts = sc ? ([
      ['prev', 'Previous scene', sc.prev, cut(clause(sc.prev), sSide), { dimColor: true }],
      ['current', 'Current scene', sc.current, `● ${cut(clause(sc.current), sMid)}`, { bold: true, color: 'claude' }],
      ['next', 'Next scene', sc.next, cut(clause(sc.next), sSide), {}],
    ] as const) : []
    const sceneRow = sc
      ? <Box flexDirection="column">
          <Box flexDirection="row">
            <Text dimColor>{'scene'.padEnd(labelW)}</Text>
            {sceneParts.flatMap(([id, , , shown, style], i) => {
              const chip = <Text {...style} hover={{ scope: `studio-scene-${id}`, underline: true, dimColor: false }}>{shown}</Text>
              return i === 0 ? [chip] : [<Text dimColor>{' › '}</Text>, chip]
            })}
          </Box>
          {sceneParts.map(([id, label, full]) => (
            <Box width={cols} display="none"
              hover={{ scope: `studio-scene-${id}`, display: 'flex' }}
              borderStyle="round" borderColor="claude" paddingX={1} flexDirection="column">
              <Text bold color="claude">{label}{st?.updated ? <Text dimColor> · checkpoint {st.updated}</Text> : null}</Text>
              <Text wrap="wrap">{full ?? '—'}</Text>
            </Box>
          ))}
        </Box>
      : null

    // Bottom status line: what runs now, else what ran last.
    const lead = act.running.at(-1)
    const status = lead
      ? <Text wrap="truncate-end">
          <Text color="claude">● </Text>
          <Text bold color={KIND_COLOR[lead.kind]}>{lead.kind}</Text>
          <Text> {lead.label}</Text>
          <Text dimColor> {ago(now - lead.startedAt)}{act.running.length > 1 ? ` (+${act.running.length - 1})` : ''}</Text>
        </Text>
      : act.isBusy
        ? <Text wrap="truncate-end"><Text color="claude">● </Text><Text>thinking</Text></Text>
        : <Text wrap="truncate-end" dimColor>
            ○ idle{act.last ? ` · last: ${act.last.kind} ${act.last.label} (${ago(act.last.ms)})` : ''}
          </Text>

    const left = u && u.tokens !== null ? Math.max(0, u.window - u.tokens) : null

    return (
      <Box flexDirection="column" height={rows} width={cols}>
        <Box key="title" flexShrink={0} justifyContent="center" width={cols}
          {...(isFramed ? { borderStyle: 'round', borderColor: 'claude' } : {})}>
          <Text wrap="truncate-end">
            <Text color="claude">{isFramed ? '✦ ── ' : '✦ '}</Text>
            <Text bold size="title">{s?.title ?? 'Reading project…'}</Text>
            <Text color="claude">{isFramed ? ' ── ✦' : ' ✦'}</Text>
          </Text>
        </Box>
        {hasSubtitle && (
          <Box flexShrink={0} justifyContent="center" width={cols}>
            <Text dimColor wrap="truncate-end">
              {s ? `${s.engine ?? 'engine not set'} · ${s.stage ?? 'stage not set'}` : ' '}
            </Text>
          </Box>
        )}
        {hasSubtitle && s?.isTarget && (
          <Box flexShrink={0} justifyContent="center" width={cols}>
            <Text dimColor wrap="truncate-start">{`watching ${s.root}`}</Text>
          </Box>
        )}
        <Box flexShrink={0} marginTop={hasSubtitle ? 1 : 0}>{phaseRow}</Box>

        <Box flexDirection="column" flexGrow={1} flexShrink={1} minHeight={0}
          marginTop={hasSubtitle ? 1 : 0} overflow="hidden">
          {s && <Box flexDirection="column" flexShrink={0}>
            <Section name="Task" />
            {stepRow}
            {todoRow}
            {sceneRow}
            {s.scope && <Row label="scope"
              value={[s.scope.title,
                s.scope.total > 0 ? `${s.scope.done}/${s.scope.total} tasks` : null,
                s.scope.target ? `by ${s.scope.target}` : null].filter(Boolean).join(' · ')} />}
            {s.hours && <Row label="hours"
              value={[`${s.hours.week} h this week`,
                s.hours.total !== null ? `${s.hours.total} h since ${s.hours.since}` : null].filter(Boolean).join(' · ')}
              dim={s.hours.week === 0} />}
          </Box>}
          <Box marginTop={s ? 1 : 0}><Section name="Session" /></Box>
          {u && u.percent !== null
            ? <Bar name="context" percent={u.percent}
                long={`${k(left ?? 0)} of ${k(u.window)} left`} short={`${k(left ?? 0)} left`} />
            : <Row label="context" value="n/a until the first reply" dim />}
          {u && u.limits.length > 0
            ? u.limits.map(l => {
                const when = resetsIn(l.resetsAt, now)
                return <Bar name={LIMIT_LABEL[l.kind] ?? l.kind} percent={l.percent}
                  long={when} short={when.replace('resets in ', '')} />
              })
            : <Row label="plan limits" value="not reported yet (after the first reply; API keys have none)" dim />}
          <Row label="cost" value={u?.usd != null ? `$${u.usd.toFixed(2)} (estimate)` : 'n/a'} />
          <Row label="sessions" value={s ? `${fmt(s.sessions)} since ${day(s.firstSessionAt)}` : '…'} />

          {s && <Box flexDirection="column">
            <Box marginTop={1}><Section name="Code" /></Box>
            <Row label={`${s.codeRoot}/`} value={`${fmt(s.codeLines)} lines · ${fmt(s.codeFiles)} files`} />
            <Row label="prototypes/" value={`${fmt(s.protoLines)} lines · ${fmt(s.protoFiles)} files`} />
            <Row label="uncommitted" value={s.uncommitted
              ? `+${s.uncommitted.added} −${s.uncommitted.removed} in ${s.uncommitted.files} files` : 'n/a'} />
            <Row label="tests" value={`${fmt(s.tests)} files · ${fmt(s.scenarios)} scenarios`} />

            <Box marginTop={1}><Section name="Docs" /></Box>
            <Row label="GDDs" value={fmt(s.gdds)} />
            <Row label="ADRs" value={fmt(s.adrs)} />
            <Row label="gate checks" value={fmt(s.gateChecks)} />
            <Row label="playtests" value={fmt(s.playtests)} />
            <Row label="all .md" value={fmt(s.mdDocs)} dim />

            <Box marginTop={1}><Section name="Art & audio" /></Box>
            <Row label="images" value={fmt(s.images)} />
            <Row label="audio" value={fmt(s.audio)} />
            <Row label="generated" value={'n' in s.ledgerEntries && s.ledgerEntries.n === 0
              ? 'none in assets/provenance.yaml'
              : `${fmt(s.aiAssets)} AI of ${fmt(s.ledgerEntries)} ledgered`} />
            {s.byTool.slice(0, 4).map(t => <Row label={`  ${t.tool}`} value={String(t.n)} dim />)}

            {s.notes.map(note => <Text dimColor italic wrap="truncate-end">! {note}</Text>)}
            <Text dimColor wrap="truncate-end">read {ago(now - s.at)} ago · /studio-dashboard refresh</Text>
          </Box>}
        </Box>

        <Box flexDirection="column" flexShrink={0}>
          {rows >= 10 && <Text dimColor>{'─'.repeat(cols)}</Text>}
          {act.skill && <Text wrap="truncate-end"><Text dimColor>skill </Text><Text bold color="claude">/{act.skill}</Text></Text>}
          {status}
        </Box>
      </Box>
    )
  })
}
