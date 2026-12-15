# Studio dashboard

A Claude Code mod that docks a **Studio** pane beside the chat for game
projects built with Super Gamedev Agent. It shows the project's title, the
seven phases with the current one in a green block, a context-window bar,
code, document and art statistics, and a status line naming the skill, MCP
call, script or subagent running now.

Full guide: [`.claude/docs/studio-dashboard.md`](../../.claude/docs/studio-dashboard.md).

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install studio-dashboard --marketplace lwz7512/super-gamedev-agent
```

Answer `y` to add the marketplace, then pick a scope. Or, from a clone of
this repository, run it from its folder without installing:

```bash
claude --plugin-dir tools/studio-dashboard
```

## Use

```
/studio-dashboard                      open the pane
/studio-dashboard ~/games/MyGame       watch another project folder (remembered)
/studio-dashboard here                 go back to this session's project
/studio-dashboard refresh              re-read the project now
```

The pane opens by itself in the terminal's fullscreen layout when the window
is wide enough to dock it (about 144 columns); otherwise type the command.

## Tests

```bash
claude plugin validate tools/studio-dashboard
claude plugin test tools/studio-dashboard
```
