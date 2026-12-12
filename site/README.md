# Documentation site

The site at <https://lwz7512.github.io/super-gamedev-agent> is generated from
the files already in this repo. There is no separate copy of the docs here:
this folder holds only the generator and its assets. To change what a page
says, edit the source file it is built from, not anything in `site/`.

## What is in this folder

| File | Purpose |
|---|---|
| `build.py` | The whole generator: Markdown to HTML, layout, navigation, catalogs, search and `sitemap.xml` |
| `banner.py` | Draws `assets/banner.svg`, the pixel-art banner (standard library only) |
| `assets/style.css` | The site's styling |
| `assets/banner.svg` | The banner used by the home page and the repo `README.md` |

## Where each page comes from

| Site section | Built from |
|---|---|
| Home (`index.html`) | `README.md` (its banner, links and badges are replaced by the site's hero) |
| Guides (`guide/`) | The `GUIDES` table near the top of `build.py`: each entry maps a repo doc to a page, a title, a summary and a group (Getting started, Layers, Reference). Order is reading order |
| Studio skills (`skills/`) | `.claude/skills/*/SKILL.md`, grouped by the sections of `.claude/docs/skills-reference.md` |
| Agents (`agents/`) | `.claude/agents/*.md`, grouped by `.claude/docs/agent-roster.md` |
| Knowledge library (`library/`) | `.claude/library/skills/**/SKILL.md`, grouped by `LIBRARY_CATEGORIES` in `build.py` |
| Vault (`vault/`) | `vault/modules/*/*/module.json` and its `README.md`, `vault/lessons/*.md`, `vault/addenda/*.md` |

A skill or agent that the skills reference or roster does not list still gets a
page, under an "Other" group, and the build prints a `note:` naming it. Add it
to the right section of that file to place it properly.

Links between repo files are rewritten to the matching site page when one
exists, and to the file on GitHub otherwise. Skill, agent and library names in
code spans link to their pages automatically.

## Build it locally

```bash
pip install markdown==3.9          # the version CI uses
python site/build.py --out _site   # _site/ is gitignored
open _site/index.html              # or serve it: python -m http.server -d _site
```

The build deletes its output folder first, so it refuses to write into a
non-empty folder it did not make (one without its `.nojekyll` marker).

To redraw the banner after editing `banner.py`:

```bash
python3 site/banner.py site/assets/banner.svg
```

## Publishing

`.github/workflows/pages.yml` runs `python site/build.py --out _site` on every
push to `main` (or by hand from the Actions tab) and deploys the result to
GitHub Pages. Nothing is published from a local build.

## Common changes

- **Add a guide page:** add the repo doc to `GUIDES` in `build.py` with its
  site path, title, one-line summary and group. If the group has a phase map
  on the guides index (`GUIDE_MAPS`: phases as columns, one lane per guide,
  with when to read it and where it applies), add a lane for it too, and keep
  the lanes in the same order as the cards. The build stops if a lane names a
  doc that is not a guide or a phase outside 1–7.
- **Add a skill or agent:** nothing to do here. Its page appears on the next
  build; list it in `skills-reference.md` or `agent-roster.md` to group it.
- **Change a page's text:** edit the source file from the table above.
- **Change the look:** `assets/style.css`, or the page template in
  `Site.page()` in `build.py`.
- **Add a dark-mode colour:** write it twice, as the existing rules do: once
  inside `@media (prefers-color-scheme: dark)` under
  `:root:not([data-theme="light"])` (the system is dark and the reader has not
  chosen day mode), and once under `:root[data-theme="dark"]` (the reader chose
  night mode). The day/night button in the header sets `data-theme` on `<html>`
  and remembers it in `localStorage` (`sga-theme`); with no choice saved, the
  site follows the system.
