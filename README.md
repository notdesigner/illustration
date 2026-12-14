# Illustration

A skill for coding assistants that draws line illustrations in one fixed drawing language, in a researchy
look: thin construction lines through the figure, dots on its corners, small numbers that measure it. You give a
title and a count ("Provenance için 10 tane yap"); the assistant works out what the thing does, plans
what each drawing says, writes it as a scene of named parts, and a fixed renderer turns
each scene into an SVG. Add a Figma link and the set also lands on a page named **Result** in that file,
as editable vectors with named layers.

## What you need

- **Claude Code**, **Codex** or **Antigravity**.
- **Node 18 or later.** Nothing else to install.
- **Optional: Figma's MCP server**, connected to the assistant and signed in to an account that can edit
  the file ("Connect Figma" below), for sets placed straight into Figma. Without it the skill draws SVG
  files that paste into Figma as they are.

## Install the skill

### Claude Code

```
/plugin marketplace add notdesigner/illustration
/plugin install illustration@illustration
```

### Codex

```
codex plugin marketplace add notdesigner/illustration
```

then install "Illustration" from the Plugins list. Or, without the plugin system, clone the
repository and copy the skill into Codex's skills folder:

```
git clone https://github.com/notdesigner/illustration
cp -r illustration/skills/illustration ~/.agents/skills/
```

### Antigravity

```
agy plugin install https://github.com/notdesigner/illustration
```

Or copy `skills/illustration` into `~/.gemini/config/skills/`.

## Connect Figma

The skill writes to Figma through Figma's own MCP server, `https://mcp.figma.com/mcp` (its `use_figma` and
`upload_assets` tools). Connect it once; the assistant asks you to sign in to Figma the first time.

- Claude Code: `claude mcp add --transport http figma https://mcp.figma.com/mcp`
- Codex: `codex mcp add figma --url https://mcp.figma.com/mcp`
- Antigravity: Figma's guide does not list it; add the same address as a remote MCP server in its settings.

Figma's guide is at https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/ .
Figma limits how many calls a seat may make (https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/);
placing a set takes a handful of them.

## Use

In a project folder, ask in your own words:

```
Provenance için 10 tane yap
```

The drawings are written to `illustrations/provenance/` in the project: `svg/` (one SVG per drawing,
460 × 527), `png/` (previews) and `scenes.json` (what later changes start from). Nothing opens in the
browser and nothing is asked.

To have them in Figma too, add the file's link:

```
Provenance için 10 tane yap: https://www.figma.com/design/<file>/<name>
```

- The set goes into a section named after the title, on the page **Result**. The page is made when the
  file has none; nothing else in the file is touched.
- Another title goes into a new section under the last one. Asking for the same title again makes a new
  section ("Provenance 2"); an earlier set is not overwritten.
- To change a drawing, name it by its number: "2'de küpü küçült", "5'i at, yenisini üret". The new drawing
  takes the old one's place.
- Every drawing comes in the researchy look: thin construction lines through the figure, dots on its
  corners, small numbers that measure it. For plain drawings, say so ("sade", "plain"). The same set
  also renders as plain drawings, so one scene gives both the low and the high version.
- When a drawing is wrong, say what is wrong with it. The assistant fixes it and writes the lesson into
  the skill (`references/verdicts.md`), so the same mistake is not drawn again.

The scene files and the SVGs are kept in an `illustrations` folder in the project; later changes start
from them.

## Update

Claude Code: `/plugin marketplace update illustration`. Codex and Antigravity: run the install command again.
An update replaces the installed copy, including what the skill wrote into itself: the lessons from your
feedback (`references/verdicts.md`) and drawings you added to its references (`examples/approved.json`).
Keep a copy of those two files if you use them.

## What has been run

Drawing a set and placing it in Figma have been run in Claude Code, from a working copy of the skill. The
install commands above, and Codex and Antigravity as a whole, have not been run end to end yet.
