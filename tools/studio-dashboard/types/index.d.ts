/** A count that could not be read says why, instead of showing 0. */
export type Count = { n: number } | { na: string }

export type Stats = {
  /** When this snapshot was taken (ms). */
  at: number
  /** The project folder these figures were read from. */
  root: string
  /** True when that folder is not the session's own (set by /studio <path>). */
  isTarget: boolean
  title: string
  /** Where the title came from, e.g. "project.yaml". */
  titleFrom: string
  /** project.stage as written, or null when unset. */
  stage: string | null
  /** 0-6 into PHASES, or -1 when the stage is unset or unknown. */
  phase: number
  engine: string | null
  codeRoot: string
  /** Transcripts of this project in every Claude config dir's projects folder (one per session). */
  sessions: Count
  firstSessionAt: number | null
  codeFiles: Count
  codeLines: Count
  protoFiles: Count
  protoLines: Count
  uncommitted: { files: number; added: number; removed: number } | null
  gdds: Count
  adrs: Count
  gateChecks: Count
  playtests: Count
  mdDocs: Count
  images: Count
  audio: Count
  ledgerEntries: Count
  aiAssets: Count
  /** Generated assets per tool, from assets/provenance.yaml. */
  byTool: { tool: string; n: number }[]
  tests: Count
  scenarios: Count
  /** The checkpoint's last, current and next step (production/session-state/active.md); null without one. */
  steps: {
    last: string | null
    /** Where `last` came from: the checkpoint's Last step field, or the newest commit's subject. */
    lastFrom: 'checkpoint' | 'commit' | null
    current: string | null
    next: string | null
    /** The checkpoint's Updated field as written. */
    updated: string | null
  } | null
  /** Where the content being built sits in the story: the checkpoint's Previous / Current / Next scene; null when none is set. */
  scene: { prev: string | null; current: string | null; next: string | null } | null
  /**
   * The next task: the first open top-level item of the active milestone's checklist,
   * skipping "Optional" items and the one the checkpoint's Current task names
   * ("task N", and "week W" when given); null without one.
   */
  todo: {
    /** The item's text, continuation lines joined, markdown marks kept. */
    text: string
    /** The bold line or heading above it ("Week 7: bug fixes, panel, dry run"); null without one. */
    group: string | null
    /** Its sub-items, in order. */
    subs: { text: string; done: boolean }[]
    /** Open top-level items in the whole checklist, this one included. */
    open: number
  } | null
  /** The active milestone (production/milestones/*.md, "> **Status**: Active"); null without one. */
  scope: {
    title: string
    file: string
    /** Checklist items ticked ("- [x]") and in all ("- [ ]" or "- [x]"). */
    done: number
    total: number
    /** The first date on the "> **Target**:" line; null without one. */
    target: string | null
  } | null
  /** Active Claude Code session time in hours, summed from production/time-log.jsonl, which each refresh updates from the transcripts (gaps over 15 min idle). */
  hours: {
    /** This week, Monday to Sunday (UTC). */
    week: number
    /** Since the active milestone's Decided date; null without one. */
    total: number | null
    since: string | null
  } | null
  /** Problems met while reading, shown dim at the bottom of the stats. */
  notes: string[]
}

export type Usage = {
  tokens: number | null
  window: number
  percent: number | null
  usd: number | null
  startedAt: number
  /** The plan's usage windows as /status shows them (five_hour, seven_day, spend_limit). */
  limits: { kind: string; percent: number; resetsAt: number | null }[]
}

export type Running = {
  id: string
  kind: 'skill' | 'mcp' | 'script' | 'shell' | 'agent' | 'tool'
  label: string
  startedAt: number
}

export type Activity = {
  /** True between the main loop's turn.start and turn.complete. */
  isBusy: boolean
  /** The skill this turn runs (Skill tool or a typed /command), if any. */
  skill: string | null
  /** Tool calls in flight, oldest first. */
  running: Running[]
  /** The last thing that finished, for the idle line. */
  last: { kind: Running['kind']; label: string; ms: number; at: number } | null
}

declare module 'claude-code' {
  interface PluginState {
    'studio-dashboard': {
      stats: Shaped<Stats | null>
      usage: Shaped<Usage | null>
      activity: Shaped<Activity>
      /** The project the pane watches when it is not the session's own; null for the session's. */
      target: Shaped<string | null>
    }
  }
}
