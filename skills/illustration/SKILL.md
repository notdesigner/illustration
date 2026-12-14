---
name: illustration
description: >-
  Line illustrations in one fixed drawing language, the researchy look: isometric blocks, perspective globes, flat rings and lobes, each carrying one idea specific to its title, drawn together with their construction lines, corner dots and small measuring numbers. Writes scenes (named parts) that a fixed renderer turns into Figma-ready SVGs, validates them and previews them; when the request carries a Figma link, it also places the drawings in that file, on a page named Result. Use it whenever someone asks for illustrations, drawings or visuals for a title, concept, feature, card or principle ("illustrations for Moderation", "make 5 for Provenance", "Moderation için 5 tane oluştur", "Provenance için 10 tane yap", "Accountability, 3 tane", "N tane çiz"), asks to change drawings in an existing set under illustrations/ ("2'de küpü küçült", "5'i at yerine yenisini üret"), asks to add a drawing to the references ("3'ü referanslara ekle"), asks for a plain version without the construction lines ("sade", "plain", "low complexity"), or offers a picture or link as inspiration for this style. Not for UI design, icons, diagrams, charts or illustration in other styles.
---

# Illustration

A design studio draws line illustrations for ElevenLabs. The client gives a title and usually one sentence under it, for example **Moderation** — "We actively monitor content generated with our technology." The designer then asks for a handful of drawings, often in Turkish: "Moderation için 5 tane oluştur".

Two things go wrong with drawings like these:

1. **They all follow one template and say nothing.** Shapes come first, the meaning is attached as a label, and with the title covered only a pattern is left. The client's words for earlier work: "they look nice but mean nothing".
2. **Each one is drawn freehand and the set falls apart.** Stroke widths, dot spacing, the isometric angle and the globe's perspective drift a little each time, and the drawings stop looking like one hand made them.

This skill prevents both. You write each drawing as a **scene**: a short list of named parts (a box here, a globe there, a dotted link between two anchors), never raw SVG. A fixed renderer owns every stroke, colour, dot pattern, marker size and projection, so every drawing comes out in the same pen. A validator rejects what breaks the rules and says why. That leaves your judgment for the one thing that cannot be automated: what each drawing says.

The style source is the illustration language of ElevenLabs' safety page and the studio's own approved drawings. The client's own drawings are building blocks and inspiration; never hand one back as output.

**Every title is ElevenLabs'.** This skill draws for one client. A title names something of theirs: a product, a feature, a principle, a page section. Moderation today, Dubbing tomorrow, something not yet released after that. The titles change all the time, so nothing here is a list of them and none has a recipe: the examples in these files show the method, never the answer for a word. For each title, first work out what the thing does at ElevenLabs, an AI audio company (voices, speech, sound, the people who make and hear them, the rules they are held to), then find the relations in that. A title you have never seen is the normal case, not an exception.

**The references set the pen, not the picture.** The approved drawings fix how a line looks. They do not fix which side a globe is seen from, how the guide cube is drawn, or whether there is one. A set where every globe shows the same face and every box scene stands in the same dotted cube is the template again, one level up. Think of each form as a thing in space that can be turned, and of the pen's few lines (ink, pale, dotted, solid guide) as a kit to recombine; step 4 says how.

## What is in this folder

- `scripts/render.mjs`: expands scenes, validates them, writes SVGs and previews.
- `references/figma.md`: how to put a set into a Figma file, on a page named Result, when the request carries a Figma link.
- `references/meaning.md`: how to plan what a drawing says. The relation dictionary. A worked example.
- `references/composing.md`: ways of putting the same parts together (nest, fan, turn, overlap, stack, cross, one among many, swapped line roles). Moves, not drawings.
- `references/parts.md`: every part, its options, defaults, anchors and item names, per space.
- `references/sketch.md`: the sketch layer that makes the researchy look: construction lines through the figure, dots on its corners, numbers that measure it. Every drawing has one; read it before writing the first.
- `references/style.md`: the style in numbers, every validator rule with its reason and the usual fix, things to avoid.
- `references/verdicts.md`: what the studio said when it looked at earlier sets, and the rules taken from it. Read before planning and before looking.
- `examples/references.json`: the studio's approved drawings as scenes, each with its `sketch`: the house style. Twelve come from the studio's "researchy" sheet; three are its first drawings, given the same look. Read them; never copy them.
- `examples/approved.json`: drawings the studio approved later. Same shape; starts empty, and an empty list is fine.
- `examples/demos.json`: part demos (rings on an axis, lobes, nested cubes), sketched too. They show a part, they claim no meaning; a set may list them in `read`.

The command needs Node 18 or later and nothing else (no packages to install). In the commands below, `<skill>` is the folder that holds this file; when its path has spaces, quote it: `node "<skill>/scripts/render.mjs" …`.

## Where the drawings go

Just draw. A request with a title and a count ("Moderation için 10 tane yap") is everything you need: do not ask which way, what style or where, and do not open anything in a browser.

- **The files, always**: the set file, the SVGs and the previews in the project's `illustrations/<title>/` folder. The SVGs paste into Figma as they are.
- **Figma, when the request carries a Figma link** and a tool that can write to the file is connected: the set is also placed in that file, on a page named **Result**, as `references/figma.md` says. With a link but no such tool, say so in one line (`references/figma.md` names what to connect) and deliver the files.

## Workflow

Follow these steps in order for every new set. Each step says which file to read; read it then, not before.

### 1. Read the brief

Take from the designer's message:

- **Title**: "Moderation".
- **Client sentence** (`text`), if given. With none, leave `text` out: it is kept as the client's own words, so never invent one. Plan from the title and from what is generally known about what the thing does, and say in the report that no client sentence was given. "Açıklama yok" or "no description" in a request means exactly this (no client sentence was given), not "do not explain".
- **Count**: the number asked for; 5 when none is given. "5 tane" means five different ideas, not five variations of one.
- **Siblings**: other titles that will sit on the same page ("Aynı sayfada Accountability ve Provenance de duracak"), the titles of earlier sets in `illustrations/`, and the reference titles (Accountability, Provenance).
- **Inspiration**: a picture, link or note, if any. See "New inspiration" below.

The set lives in the project the designer is working in (not inside the skill folder): `illustrations/<title in lowercase with hyphens>/scenes.json`, for example `illustrations/voice-isolator/scenes.json`. If that file already exists, this is a change to an existing set; see "Changing an existing set".

### 2. Plan the meaning

**Start from the word.** Before any shape, and before looking at any earlier drawing, think about the title itself and write down four to six plain facts about the thing it names at ElevenLabs: what it is, what it does, to what, for whom, what goes in and what comes out, what would be missing without it, what it leaves behind. Use the client sentence when there is one and what is generally known when there is not. A word with several meanings gets the reading that makes sense for an AI audio company; say which reading you took in the report, in one line, so the designer can correct it. Every idea in the set has to come out of one of these facts. Earlier sets of the same title and the references are looked at only afterwards, and only so that an idea is not drawn twice; they are never where the ideas come from.

Read `references/meaning.md` now, every time, and then `references/verdicts.md`: what the studio has already turned down, and why. An idea that breaks one of its rules (a chart, an arrangement of shapes with nothing tying them) is dropped here, before it costs a scene. Then, for each drawing, decide before writing any part:

- the **sentence** the drawing makes, specific to this title;
- the one **relation** that makes it, and the one **family** (box, sphere or flat) that carries it;
- the two to five **parts that matter**;
- the sibling title it could be **confused** with, and the detail that prevents it.

Get the ideas from different questions (who acts, on what, by which rule, what changes, what is prevented, what is left as evidence) so that the set holds different relations. If a drawing would sit equally well under a sibling title, the idea is wrong, however good it looks: replace it now, while it is cheap.

### 3. Read two or three references

Open `examples/references.json` and `examples/approved.json` and read the scenes of the families you plan to use. Then look at them, not only at their JSON: render the example files with previews into a temporary folder outside the project, so nothing lands in the designer's work:

```bash
node <skill>/scripts/render.mjs <skill>/examples/references.json --examples --shots --out <temp folder>/references
node <skill>/scripts/render.mjs <skill>/examples/demos.json --examples --shots --out <temp folder>/demos
```

with `<temp folder>` for example `$env:TEMP\illustration-refs` in PowerShell, `%TEMP%\illustration-refs` in cmd, `/tmp/illustration-refs` on macOS and Linux (and `approved.json` the same way when it holds scenes). Look at two or three of the previews (`png/<id>.png` in that folder) for density and proportion: how many parts, how large the figure is in the frame, how much space is left empty, and how many construction lines, dots and numbers sit around it. Match them.

List the ids you read in the set's `read` field, so whoever opens the set later knows what it was compared with. Ids from `examples/demos.json` may be listed too.

The validator rejects a scene that repeats a reference (same relation, same family, same part kinds and counts) unless it has the same `id`, which means it is that approved drawing itself. Use the same relation with a new composition, never the studio's drawing under a new sentence.

### 4. Write the scenes

Read `references/parts.md` and `references/style.md` now, both before the first scene. `parts.md` says what each part can do; `style.md` holds the thresholds the validator checks and the role guidance (`ink` for the one thing the sentence is about, `pale` for the many, `dotted` for what is not physically there), and both shape the drawing before the first render. In a box scene, read "The overlap trap" in `parts.md` before placing anything: it is the error that costs the most renders.

Write the set file: one scene per drawing, in the order you will number them for the designer.

The skeleton of a set file, every field explained:

```text
{
  "title": "Moderation",                 // the client's title; required
  "text": "We actively monitor …",       // the client's sentence, if given
  "siblings": ["Accountability", "Provenance"],  // titles this set must not be confused with
  "read": ["ref-gates-in-a-row"],        // reference ids you read
  "scenes": [                            // 1 to 12 scenes; the order is the numbering the designer uses
    {
      "id": "one-checkpoint",            // lowercase letters, digits, hyphens, at most 64; unique; the SVG file name
      "name": "One checkpoint",          // 1 to 40 characters; the drawing's short name (and its Figma layer name)
      "claim": {
        "en": "Every generated piece passes the same checkpoint.",   // the sentence; 10 to 140 characters
        "tr": "Üretilen her parça aynı denetim noktasından geçiyor."  // the same sentence in the designer's language
      },
      "relation": "sequence",            // one relation, lowercase words joined by hyphens (references/meaning.md)
      "family": "box",                   // box for iso, sphere for globe, flat for flat
      "space": "iso",                    // iso, globe or flat; one per scene
      "confusable": "Accountability (checks in a row); here …",  // the sibling it could be mistaken for, and what prevents it
      "variantOf": "…",                  // only on a variant the designer asked for: the id of the scene it varies
      "allow": [],                       // optional: item pairs allowed to run along each other; almost never needed
      "parts": [                         // 1 to 40 parts, back to front (references/parts.md)
        { "kind": "container", "name": "container" }
      ]
    }
  ]
}
```

The comments are for you; the file itself is plain JSON without them, and a key the renderer does not know (a misspelt `variantof`, say) is an error, not ignored. `siblings` is recorded for whoever reads the set later; the validator does not use it.

A complete scene, copied unchanged from `examples/references.json` (a reference, so it carries `"reference": true` and needs no `confusable`; your scenes never carry `reference`):

```json
{
  "id": "ref-gates-in-a-row",
  "name": "Gates in a row",
  "title": "Accountability",
  "claim": {
    "en": "The audio piece passes through two control surfaces in a row; the opening marks the checkpoint.",
    "tr": "Ses parçası art arda duran iki kontrol yüzeyinden geçiyor; açıklık denetim noktasını gösteriyor."
  },
  "relation": "sequence",
  "family": "box",
  "space": "iso",
  "reference": true,
  "parts": [
    { "kind": "container", "name": "container" },
    { "kind": "gate", "name": "gate-1", "at": [-0.189, 0, -0.009], "size": [0.672, 0.626], "opening": [0.336, 0.305], "drop": 0.015 },
    { "kind": "gate", "name": "gate-2", "at": [0.155, 0, -0.009], "size": [0.672, 0.626], "opening": [0.336, 0.305], "drop": 0.015 },
    { "kind": "box", "name": "piece", "at": [0.384104, 0, -0.024], "size": 0.191 }
  ]
}
```

Read it as: the guide cube; two upright frames with openings, one behind the other along `x`; a small block in front of them, on the line through the openings. The relation (a thing passing checks in a row) is made by three parts lined up on one axis.

Things that save iterations:

- Write back to front: the white faces of later parts hide what earlier parts drew under them.
- Tie parts together with anchors (`"from": "core.top"`, `"at": "a@14.75,30.67"`) instead of repeating coordinates.
- Name every part that matters. The names reach the SVG layer ids the designer sees in Figma, and they make error messages readable.
- Keep the figure large and calm, with its long side 253 to 414 (the size rule): in `iso`, the `container` already spans the right size, but a scene does not need one (a tall or wide figure may do without it); in `globe`, one globe of radius about 150 when it stands alone, nearer 120 than 150 when anything sits above or beside it (a note, a small globe, a marker out in the air), or two of about 100 and 65; in `flat`, rings with radii of about 100 to 170 (200 to 340 across).

#### Compose, do not copy

Read `references/composing.md` now. The references and demos show the pen; they are not layouts to refill. For each drawing choose the move that makes its relation visible (nested on one point, fanned, turned about a centre, overlapped, stacked, crossed, one among many, real against ghost, line roles swapped, off centre), and do not use one move three times in a set. When the designer shows pictures "for variety", they show arrangements: take the arrangement, draw it with these parts in this pen, and never the picture's own style.

#### Vary the stage

Decide the stage per drawing, after the sentence, and let the sentence choose it:

- **The guide cube** (`container`) has six looks, set with `lines`: `ticks` (dotted edges with ink corner ticks, the studio's first drawing), `dotted` (every edge dotted, corner to corner), `solid` (every edge an unbroken pale line), `frame` (a solid outline around dotted inner edges), `box` (a glass box: solid outline and front edges, the three back edges dotted) and `corners` (only the ink corner ticks). The researchy references pair `box` and `ticks`: the same figure in a glass box or between corner ticks. A dotted cube reads as a space that is not physically there; a solid one as a real enclosure; corners as a measure. Pick the one the sentence wants, and leave the cube out when the figure stands on its own.
- **The globe** can be turned with the scene's `pose`: `{ "roll": …, "tilt": … }` in degrees. A high tilt shows the pole (a view from above: oversight, a centre); a tilt near zero shows the equator edge-on (a horizon, a level); a roll leans the axis. Choose the side that puts the thing the sentence is about toward the viewer. `turn` on the globe still rotates the meridians.
- **Line kinds inside the figure**: where a part takes a `role` or a `look`, the same form can be ink, pale, dotted, wire or ghost. Use that to say which thing exists, which is many, and which is only implied, rather than repeating the look of the reference you read.

The validator rejects a set in which three or more box scenes with a container all draw it the same way, and one in which three or more globe scenes all show the globe from the same side. That is a floor, not the goal: vary because the sentences differ.

#### The researchy look

This is the house style: every scene of every set gets a `sketch`, unasked. Construction lines run through real points of the figure to the edges of the frame, dots sit on the corners they pass, and a few numbers measure the figure (`*1`, `*2.5`, `30°`, `1 2 3`). Read `references/sketch.md` now, before the first sketch, and match the references you looked at in step 3: they all carry one. Leave the sketch out only when the designer asks for plain drawings ("sade", "plain", "low complexity", "çizgisiz"); for both versions of one set, render it once as it is and once with `--plain` into its own folder. Write the figure first and get it through the validator as a plain drawing (`--plain --check`); add the sketch to a drawing that already says its sentence. A sketch never carries the meaning and never rescues a drawing that has none: with the lines and numbers covered, the look in step 6 must still pass.

### 5. Render and validate

Run, from the project folder:

```bash
node <skill>/scripts/render.mjs illustrations/moderation/scenes.json --shots
```

Options: `--check` validates only and writes nothing (prints `scene <id>: ok` per scene); `--out <dir>` writes somewhere other than next to the set file; `--shots` also takes PNG previews; `--points` prints, under each scene's line, where its named points land in the frame (`  point core.top 230.00 190.14`; see `references/parts.md`): use it with `--check` whenever you need to know where an anchor or a globe point falls (to place a note, a second globe or a marker beside it) instead of rendering and reading the SVG; `--plain` leaves every scene's `sketch` out (the same set as plain drawings; give it its own `--out`); `--examples` accepts reference and demo scenes and any number of scenes, none included, and drops the set rules on relation-and-family pairs and on `variantOf`: the example files are a collection, not a set of ideas (for checking the example files, never for a set; an empty file prints `set: no scenes, nothing to draw` and exits 0).

On success it prints one line per scene (`scene <id>: <path to svg>`), then the previews line. It writes, next to `scenes.json`:

- `svg/<id>.svg`: one drawing per file, 460 × 527, ready to paste into Figma;
- `png/<id>.png`: the previews (with `--shots`).

It also removes, from that folder, every `svg/*.svg` and `png/*.png` whose id is no longer a scene of the set (a drawing that was replaced or dropped), and says so in one line: `removed: svg/old-id.svg, png/old-id.png`. Other files are left alone, and nothing is ever removed with `--check` or on a failed run.

On failure it prints every problem, one per line, writes nothing and exits with code 1. Each line starts with `scene <id>:` or `set:` and names the part; errors found while reading a part start with `scene <id>, part <n> (<name>):`. For example:

```text
scene layers-lifted: items "core-edge-3" and "container-front-edge-1" run along each other
scene gate-check, part 3 (piece): size is required
set: scenes "one-checkpoint" and "gate-row" share relation "sequence" and family "box"
```

If a file cannot be written (a `--out` that names a file, a folder you may not write to), it prints `set: cannot write <path> (<code>)` and exits with code 1.

Look the message up in `references/style.md`: what each rule means and the usual fix. Fix the drawing: move, resize or reorder a part, or rethink the idea. Never loosen a rule, change a threshold or edit the scripts to get a scene through; the rules are what keeps a set fit to paste into Figma untouched. Add an `allow` pair only when two lines meeting is the point of the drawing. And if you find yourself nudging coordinates over and over to make a weak idea pass, go back to step 2.

### 6. Look with the title covered

Passing the validator proves the drawing is safe, not that it says anything. Look at every preview: read `png/<id>.png` in the output folder as an image. (Each preview is 920 × 1054, twice the frame size, and the drawing fills it.) For each drawing, without reading its title or sentence:

- Say in a few plain words what is there and what happens to it ("a block left two places behind it"). If the only honest answer is the geometry ("four circles that overlap"), the drawing is an arrangement and says nothing: go back to step 2 for another idea, do not move its parts about (`references/verdicts.md`, rule 3).
- Would someone call it a chart: a tree, a scale, a dial, a target, a grid? Then it is not ours, even when the validator let it through. Is every volume whole? A cube shows its outline and the three edges that meet at its near corner; anything you built from lines shows every edge you would see.
- Can the sentence be read off the drawing? Is the part that makes the relation visible at first glance?
- Does a line cross a surface it should be behind? In the `iso` space the renderer draws parts in list order: a far part written after a near one paints its white faces over it. When something looks wrong, check the order first (back to front).
- Does the figure sit comfortably in the frame, with the same density as the references?
- With the sketch: is the figure still the first thing seen, and is every number true (work it out from the sizes, do not trust the eye)? A line you cannot give a reason for goes.

Then look at the set together: same pen, same viewpoint, and no two drawings reading as the same idea. Fix the drawing that fails, and render again.

If the previews line says `no browser found; previews skipped`, or `browser wrote no preview for: …`, you could not look. Say so in the report; do not claim the drawings were checked by eye. You can still read the SVG files, but that is no substitute for seeing them. On a very long project path the browser may write no preview at all; render again with `--out` pointing at a short folder (for example `$env:TEMP\eleven` or `/tmp/eleven`) and look there.

### 7. Place the set, and report

When the request carried a Figma link, place the set now, as `references/figma.md` says. Otherwise the files are the result; open nothing.

Then report to the designer, in their language, in at most ten lines (twelve when the set has five drawings or more), with no description of the process:

- where the drawings are: the link to the Figma section, or the `illustrations/<title>/svg` folder;
- one line per drawing: its number, its name and its sentence;
- what could not be checked (previews missing, a relation with no approved example yet, no client sentence given);
- the relations you named that are not in the dictionary, all in one line (`New relations: extract, sweep`), so the studio can add them; naming a new relation is expected when none fits (`references/meaning.md`);
- which drawing you would pick yourself, and why.

## Changing an existing set

The designer refers to drawings by their number in the set ("2'de küpü küçült", "5'i at yerine yenisini üret", "3'ü beğendim"): the order of `scenes`, which is also the order in the report and in Figma.

- Edit `illustrations/<title>/scenes.json` in place. The number is the scene's position in `scenes`; keep the order.
- Change only what was asked. Keep every untouched scene exactly as it is, and keep the `id` and part names of the scene you change, so the files and Figma layers stay recognisable.
- "Replace 5 with a new one" means a new idea: go back to step 2 for that one drawing, keep its position, give it a new `id`, and check it against the other four (different relation and family).
- Render again (step 5), look again (step 6), and report only what changed. The render removes the SVG and PNG of a scene whose `id` left the set (the `removed:` line), so the folder holds only the current drawings; tell the designer when a file they may have pasted is gone.
- Variants of one drawing ("3'ün iki varyantını yap") go in the same set, right after their base, each marked with `variantOf`. A variant keeps the base's relation and family (that is what makes it a variant, not a new idea) and changes the composition: sizes, positions, counts, which part is marked. The validator lets a variant share relation and family with its base and with the base's other variants; every other pair is still checked, and a variant of a variant is rejected.

  ```text
  { "id": "one-checkpoint", "relation": "sequence", "family": "box", … },
  { "id": "one-checkpoint-b", "variantOf": "one-checkpoint", "relation": "sequence", "family": "box", … },
  { "id": "one-checkpoint-c", "variantOf": "one-checkpoint", "relation": "sequence", "family": "box", … }
  ```

## When the studio gives feedback

A remark on a drawing is worth more than the drawing. Every time, without being asked: fix what was pointed at ("Changing an existing set" above), and keep the lesson by adding an entry to `references/verdicts.md` in the skill folder, the way that file describes. State the rule for any title, never for the one the set carried, and say when the rule is your reading and not the studio's words. When the same remark was made before, the rule is not being held: say so, and say what would hold it (a check in the validator, a change in the renderer). Tell the designer in one line that it is written down and where. If a remark is not clear enough to make a rule from ("these do not work"), write down their words as they are and ask one question about what they saw; do not guess a rule and call it theirs.

## Adding a drawing to the references

When the designer says "3'ü referanslara ekle":

1. Copy the scene from the set into the `scenes` list of `examples/approved.json` (inside the skill folder; never into `examples/references.json`, which holds the studio's own sheet). Keep its `sketch`; a drawing without one is not in the house style, so give it one first.
2. Add `"reference": true` and a `"title"` with the set's title. Remove `variantOf` if it has one (its base is not in the approved file). Keep its sentence, relation, family, space and parts. Do not add a `view`.
3. Keep its `id`. If another reference already uses that id, tell the designer instead of renaming it: the same id is what tells the validator that the set's scene and the approved one are the same drawing.
4. Check the file: `node <skill>/scripts/render.mjs <skill>/examples/approved.json --examples --check`.

From then on, the approved scene is a reference like the others: future sets may not repeat it, and they may read it. The set it came from still renders, because a reference with the scene's own id counts as the same drawing, not a repeat.

## New inspiration

When the designer gives a picture, a link or a Figma frame as inspiration:

1. Look at it and measure it: which family, which shapes, what proportions, which roles (ink, pale, dotted, white face).
2. Try to build it from the existing parts in `references/parts.md`, as a new composition with its own sentence.
3. If it cannot be built, say exactly which part is missing and what it would need to do. Adding a part to the renderer is a separate job: ask the designer before touching the scripts.

ElevenLabs' own drawings are never reproduced as output; take a shape from them, not the drawing.
