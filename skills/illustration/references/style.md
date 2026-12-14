# Style

The look of an ElevenLabs illustration: the line language of the drawings on elevenlabs.io/safety and of the studio's own approved drawings. The values below live in `scripts/kit/style.mjs` and the rules in `scripts/validate.mjs`. You never write a style value into a scene; this file exists so that you understand what the renderer does and why the validator says no.

Read it before you write scenes (step 4 of the workflow, together with `references/parts.md`): the thresholds and the role guidance shape the drawing before the first render. Come back to it when the validator rejects a scene.

## Contents

- The style in numbers
- What each role is for
- The look of a good drawing
- Markers and lobes
- Shapes taken from the /safety page
- Validator rules: threshold, reason, usual fix
- Things to avoid

## The style in numbers

| | Value |
|---|---|
| Frame | 460 × 527 (the studio's Figma frame, so a pasted SVG lands at the same size) |
| Ground / white face | `#FDFCFC` / `#FFFFFF` |
| Ink line / pale line | `#7B7B7B` / `#CACACA` |
| Line width | 0.764, round caps and joins |
| Dotted line | width 1.146, dash pattern `0.01 3.07` (round dots 3.07 apart), pale colour |
| Source / target marker | diameter 5; source filled pale, target white with a pale ring |
| Grid dot, axis end dot | diameter 2.9, filled pale |
| Note text | 7.6, `Inter, 'Helvetica Neue', Arial, sans-serif`; label `#AFAFAF`, value `#CECECE` |
| Sketch layer (only in the researchy look) | construction line `#D3D3D3`, width 0.65, edge to edge; dot diameter 3, `#7B7B7B`; number 8.5, `#7B7B7B` (`references/sketch.md`) |
| Isometric view | 30°, origin (230, 263.5), 183.4 frame units per container unit |
| Globe view | origin (230, 263.5), focal 836, grid roll 18°, tilt 16° |

Two tones of line and one fill; no opacity anywhere. Depth comes from drawing order and white faces, never from shading.

## What each role is for

- `ink`: the one thing the sentence is about, and what exists: the block, the ring that matters, a solid box's edges, the container's corner ticks. Where a part lets you choose its role, give `ink` to the subject only.
- `pale`: the many, and what describes a form: the other rings, a globe's grid, a wire guide cube, the front half of an orbit.
- `dotted`: what is not physically there: an axis, a trace, a link, a boundary, the half of an orbit behind the globe, a ghost volume or plane.
- `guide`: the dotted line's colour and weight, drawn unbroken. Only the guide cube uses it (`lines`: `solid` or `frame`): a stage that is really there.
- `face`: a white surface that hides what is behind it, so depth reads without shading.
- `source` / `target` / `grid`: markers. Filled means where something comes from, hollow means where it arrives, small means a grid crossing or the end of an axis. Markers are rare and each one means something; at most one source and one target.

## The look of a good drawing

- One family per drawing: isometric blocks and planes, or globes, or flat rings and lobes. The space you pick enforces this.
- Box scenes usually stand inside the dotted guide cube (`container`). It is the same in every drawing and gives scale and a stage. It is not required: a tall or wide figure may do without it.
- The figure is large and calm: it fills most of the frame (the validator wants its long side between 55% and 90% of the frame width), uses few parts and leaves empty space. Two to five parts carry the idea; the reference scenes use 4 to 13 parts in all, counting links.
- Nothing is decorative. Every part is there because the sentence needs it.

## Markers and lobes

- **A marker is the final accent, not the idea.** Markers are small (diameter 5) and pale by design, so a drawing whose meaning rests on a marker alone reads as empty. Carry the idea with the parts: the thing the sentence is about in `ink`, the rest `pale` or `dotted`; then put the marker where it confirms what the drawing already says.
- **Lobes come in groups.** A single lobe, or two lobes pointing opposite ways, reads as an object: a drop, a pin, a figure eight. Use lobes in groups of three or more from one base point (the /safety shape), or choose another part.

## Shapes taken from the /safety page

ElevenLabs' own illustrations are building blocks and inspiration only; never rebuild one of them as an output. `examples/demos.json` shows each as a bare part demo:

- **Rings on an axis**: ellipses stacked on a dotted vertical axis with end dots, one ring in ink, the others pale, one dotted. Use it for layers, levels, a sequence of states measured along one line. Built from `flat` `axis` and `ring`.
- **Lobes meeting in one point**: petals sharing a base, with dotted axes. Use it for several things growing from one origin. Built from `flat` `lobe` and `axis`.
- **A solid cube inside a pale wire cube**: containment where the inside stays visible. Built from `iso` `box` with `look: "wire"` around a solid `box`.

Reuse the shape, not the arrangement: change the count, proportions, roles or what is marked so the drawing says your sentence.

## Validator rules

Each message starts with `scene <id>:` or `set:` and names the part or item. Fix the drawing; never ask for a looser rule.

| Rule | Message (abridged) | Why | Usual fix |
|---|---|---|---|
| Frame margin: every drawn point inside x 14–446, y 14–513 | `item "…": point (x, y) is outside the frame margin` | Figma frames are placed edge to edge; a stroke at the edge gets cut or touches the neighbour. | Move or shrink the part named. In `iso`, keep points inside the container. |
| Text margin: every text inside x 14–446, its width estimated as 0.55 × 7.6 per character; a note label within its 48-unit column | `item "…": text runs outside the frame margin (x 14..446): from A to B`; `note "…", line N: label "…" is about W wide; its column holds 48` | A note cut at the frame edge, or a label running into its value, has to be fixed by hand in Figma. | Move the note (`side`, `at`) or shorten the text; a label holds about 11 characters. |
| Size: long side of the drawing 253–414 | `the drawing's long side is N, it must be 253 to 414` | Every drawing in a set should look the same size side by side and the page. | Scale the main parts; in `iso`, a `container` alone gives 366.8. |
| Overlap: two visible strokes closer than 1.15, at less than 3° to each other, for 7 or more units | `items "a" and "b" run along each other` | Lines on top of each other look like a mistake and have to be cleaned by hand in Figma. | Move one part a little, or change a size so the edges no longer line up. In `iso`, edges along `x` coincide when their `y − z` is equal, along `y` when `x − z` is, vertical ones when `x − y` is; the container's edges sit at 0 and ±1 (table and fix in `references/parts.md`, "The overlap trap"). Only if the coincidence is the point, add the pair to `allow`. |
| Body: at least one box, plane, gate, ring, lobe or globe | `no body: the scene is only lines, links and dots` | Lines and dots alone make a chart (a tree, a scale, a lattice). The studio turned those down: our drawings show bodies (`references/verdicts.md`). | Do not add a ring to get through. The idea is a chart; go back to step 2 and find one that has a body something happens to. |
| Touching curves (flat scenes only): two curved items may share a run of up to 90 units | same message beyond that | Rings that meet in one point are a way of composing; rings nearly on top of each other are a mistake. | Move one centre, or change one radius clearly. |
| Hidden part: a solid box, solid plane, gate, globe or face ring with less than 35% of its outline visible | `part "…" is hidden: only N% of it is visible (at least 35%)` | A part you cannot see cannot carry meaning, and a sliver of outline reads as noise. | Space the parts out, make the front part smaller, or reorder. |
| Unseen part: any part (the container excepted) none of whose items shows anything: no visible stroke, and no dot outside later white faces; text does not count | `part "…" is hidden: nothing of it is visible` | A part drawn wholly behind others (a wire box inside a solid one, a link behind a block) is invisible on the page and a stray layer in Figma. A box whose edges are partly under another part's face still shows, and passes. | Move the part into view, or write it after the part that covers it. |
| Hidden dot: a marker, axis end or grid dot whose centre lies inside a later white face | `item "…" is hidden under the white face "…"` | The SVG keeps the dot under the face: invisible on the page, a stray layer in Figma. | Move the dot or the face, or write the dot after the face. |
| Nothing visible: no stroke of the drawing is visible | `the drawing has no visible stroke` | A drawing of dots alone, or one whose strokes all lie under faces, is empty. | Add the parts that carry the sentence. |
| Marker clearance: a stroke of another item passes a source or target marker between 0.5 and 4 away | `marker "…" has a stroke of "…" passing N away (it should touch, within 0.5, or keep 4 clear)` | A near miss looks like a misplaced dot. | Put the marker on the line (use an anchor) or move it away. |
| Budget: at most one source, one target, one note | `at most one source is allowed, found N` | One origin and one destination keep the relation readable. | Turn extra markers into `grid` dots or drop them. |
| Parts: 1 to 40 per scene; a `line` or `curve` holds at most 200 points | `parts must hold 1 to 40 parts`; `pts must hold at most 200 points` | A drawing that needs more is a pattern, not an idea. Checked before the parts are read. | Simplify. |
| Fields | `unknown key "…" (allowed: …)` (on a scene, and `set: unknown key "…"` on the set); `id must be lowercase letters, digits and hyphens`; `id must be at most 64 characters`; `id "con" is a reserved file name on Windows` (also `nul`, `prn`, `aux`, `com1`…`com9`, `lpt1`…`lpt9`); `claim must be an object …`; `claim.tr must be a string`; `set: text must be a string`; `name must be 1 to 40 characters`; `claim.en must be 10 to 140 characters`; `relation must be lowercase words joined by hyphens`; `family must be box, sphere or flat`; `family "…" does not match space "…"`; `confusable must say what this drawing could be mistaken for` | The plan is part of the scene: no sentence, relation or confusable check means no idea yet. | Write the missing plan; see `references/meaning.md`. |
| Reference-only options | `view is only allowed in a reference scene`; `… lats is only allowed in a reference scene` | One fixed view for every new drawing. | Remove the option. |
| Shape of `view` and `allow` | `view must be an object with numbers origin [x, y], focal (positive), roll and tilt`; `allow must be a list of [item, item] pairs of names` | Checked before the parts are read, so a malformed value gives this message, not a crash. | Write the value in the shape shown. |
| Examples flag | `reference and demo scenes are accepted only with --examples` | Reference and demo scenes are not output. | Remove `reference`/`demo` from your scene. |
| Set size | `set: a set holds 1 to 12 scenes, found N` | More is no longer a set to compare. Does not apply with `--examples`: the example files may hold any number, and an empty one is fine. | Split the set. |
| Unique ids | `set: id "…" is used by more than one scene` | Files are named by id. | Rename. |
| Variety | `set: scenes "a" and "b" share relation "…" and family "…"` | Five drawings must be five ideas. A variant (`variantOf`) and its base, or two variants of one base, are exempt. Does not apply with `--examples`. | Change the relation of one of them (a new idea), or carry it with another family. If the designer asked for variants, mark them with `variantOf`. |
| Variants | `set: scene "…" is a variant of "…", which is not a scene in this set`; `… which is itself a variant`; `… but has relation "…" and family "…" (its base has "…" and "…")`; `set: scene "…": variantOf must be the id of another scene in the set` | A variant is the same idea composed differently, next to its base. Not checked with `--examples`. | Point `variantOf` at a base in the set that is not a variant, and keep the base's relation and family. |
| No repeats | `set: scene "…" repeats reference "…" (same relation, family and parts)` | Output is always new; the studio's drawings are not handed back. A reference with the scene's own id is that scene, approved, and does not count. | Build a new composition: other part kinds or counts, or another relation. |
| Read list | `set: read lists "…", which is not a reference id` | | Use an id from `examples/references.json`, `examples/approved.json` or `examples/demos.json`. |

Errors while reading the parts start with `scene <id>, part <n> (<name>):`, for example `scene gate-check, part 3 (piece): size is required`, `size must be a positive number`, `opening must be smaller than size in both directions`, `from and to are the same point`, `unknown option "radius" (allowed: name, at, r, normal, role)`, `from: part "core" is not defined before this part`, `at: "a@-80,0" is on the far side of globe a`. They mean what they say: fix the option, write the referenced part earlier, or choose a point that faces the viewer.

The rules above are checked on the figure. A scene's `sketch` (the researchy look) is left out of them and has its own, listed in `references/sketch.md`: its construction lines reach the frame's edges and run along the figure's edges on purpose.

Passing the validator means the drawing is safe to hand over, not that it means anything. That is what the look with the title covered is for.

## Things to avoid

- Fills other than the white face: no grey areas, no colour.
- Hatching, texture, gradients, shadows.
- Arrows, icons, pictograms, logos, recognisable objects drawn line by line.
- Explanatory words inside the drawing. The only text allowed is a data note, and only when the designer asks for it and supplies the text, and the numbers of a sketch (`references/sketch.md`): measures, never words.
- Two families in one drawing (a globe next to a block). One space per scene makes this impossible; do not fake it with lines.
- Decorative extra parts that do not serve the sentence.
