# Meaning

How to decide what a drawing says before any part is written. Read this at step 2 of the workflow, every time.

## Contents

- One relation per drawing
- The plan of one drawing
- What each family can carry
- Writing the sentence
- Angles from one title
- The relation dictionary
- Confusable titles and the swap test
- The set rule
- Worked example: Transparency

## One relation per drawing

The client's complaint about earlier illustrations was "they look nice but mean nothing". The shapes came first and the meaning was attached afterwards as a label; cover the label and only a pattern is left.

In the drawings the client and the studio accept, the meaning is carried by one geometric relation, not by a recognisable object and not by a label:

- several flat surfaces, each tied by a dotted link to one point on a core block: every derived version traces back to one source;
- a small block on the line that runs through the openings of two upright frames: a thing passes checks in a row;
- a solid block inside a dotted ghost cube, and the same block again inside a pale wire cube beside it, joined by two dotted lines: the inner geometry is rebuilt in a new carrier while the first stays;
- two globes of different size with the same grid, a filled marker on one and a hollow marker at the same latitude and longitude on the other, joined by a dotted curve: the same position on two records;
- one globe with two orbits that cross at a single marked point above its surface: two independent controls meet at one point.

So the unit of work is the relation. Decide it first; the parts follow from it.

## The plan of one drawing

Write these down for every drawing before writing parts. Most of them go into the scene, where the validator checks that they are present:

- **Sentence** (`claim.en`, plus `claim.tr` or the designer's language): what the drawing says, specific to this title.
- **Relation** (`relation`): one, from the dictionary below or a new one you name.
- **Family** (`family`, fixed by `space`): box, sphere or flat. One per drawing.
- **The parts that matter**: two to five; say which one makes the relation.
- **Confusable** (`confusable`): which sibling title this drawing could also sit under, and the detail that prevents it.

Then test the plan:

- **Cover test.** Title hidden, can the sentence be read off the drawing? If it needs the title, choose a clearer relation; do not add parts.
- **Swap test.** Put it under a sibling title. Does it still fit? Then the idea is wrong, however good it looks; change it.
- **One-relation test.** Can a part be removed without losing the sentence? Remove it. Are there two relations? Split them into two ideas or drop one.

A beautiful arrangement without a sentence is a pattern. Discard it.

## What each family can carry

Plan only what the parts can draw, so that a plan made now survives writing the scene. The parts and their options are in `references/parts.md`.

| Family (space) | Parts | What they can express | What cannot be drawn |
|---|---|---|---|
| box (`iso`) | `container`, `box` (solid, wire, ghost), `plane` (solid, ghost), `gate`, `ring`, `line`, `link`, `axis`, `marker` | Blocks and their layers; sheets at levels; passing through frames; one volume held in another and still visible; ties between anchors; rings around or through a block; a dotted slot where something is not. | A tilted or turned box or plane: every box is square to the axes and every plane is horizontal. What stands behind a `gate` is hidden except through its opening. No curves other than circles. Boxes and planes centred on the container's centre lines run into the overlap trap (`references/parts.md`). |
| sphere (`globe`) | `globe` (open, fine or no grid; placed at a frame point or on a point of another globe), `orbit`, `parallel`, `link` (straight or bowed), `marker`, `note` | Positions on a surface; the same position on two records; paths and controls around a sphere; a band or level on the surface; a small body on or above a large one; one data note. | Anything on the far side: only the half facing you can be marked. The view and the grid are fixed. No straight surfaces or blocks; a parallel on a grid latitude is rejected. |
| flat (`flat`) | `ring` (circle or ellipse, may be a white face), `lobe`, `curve`, `line`, `link`, `axis`, `marker` | Levels or states as rings on an axis; growth from one point (three or more lobes); a limit and what is inside or outside it; traces and paths as curves. | Depth, except drawing order and face rings. One lobe, or two opposite ones, reads as an object (`references/style.md`). No approved concept drawing yet: only the demos show the space. |

## Writing the sentence

- Subject, action, object: "Every layer is lifted out in order", not "Layers and order".
- Describe what is drawn, in words a viewer could check against the picture: "two controls cross at one marked point", not "trust is ensured".
- Specific to the title: the sentence should not read equally well under a sibling title.
- 10 to 140 characters in `claim.en`. Write `claim.tr` (or the designer's language) as a faithful translation, not a new idea.

## Angles from one title

A set of five is five ideas, not five variations of one. Get them from the title and the client's sentence by asking these six questions, in turn, and keep the strongest answers:

- **Who acts?** Who does the thing the title names?
- **On what?** What does the action touch, and what does that thing look like as a form?
- **By which rule?** What is everything held to?
- **What changes, what stays?** What is different afterwards, and what is unchanged?
- **What is prevented?** What can no longer happen?
- **What is left as evidence?** What mark, record or trace remains?

The titles are ElevenLabs' and keep changing; the questions are the method for all of them, and the two examples below are examples, not entries to look up.

For Dubbing (speech carried into another language, the speaker's voice kept), the same questions give at least: one voice leaves and arrives in several places unchanged in shape; what is said is swapped while the outline of who says it stays; two tracks run side by side and meet at the same moments; one source feeds many languages at once. For Moderation, "We actively monitor content generated with our technology" gives at least: everything passes the same checkpoint; every output is measured against the same limit and the one that exceeds it shows; one vantage point sees all outputs; a scan sweeps the whole; the watch is continuous, the same check coming back at every step rather than once at the start. Each is a different relation, and each can take a different family.

When there is no client sentence, do not invent one: leave `text` out of the set (it would be kept as the client's words), run the same questions on the title and on what is generally known about what the thing does, and say in the report that no client sentence was given.

## The relation dictionary

Use these slugs in `relation` when one fits. The dictionary is open, and new relations are normal: every trial set so far needed at least one that is not here. When none fits, name a new one rather than forcing a listed one onto the idea:

- one or two lowercase words for what happens, joined by a hyphen: `extract`, `in-view`, `sweep`;
- write its sentence as for any other drawing;
- in the report, list every new relation of the set in a single line (`New relations: extract, sweep`), so the studio can add them here.

| Relation | What it says | Built from | Approved example |
|---|---|---|---|
| `sequence` | A thing passes surfaces or stages one after another. | `iso` `gate`s with a `box` on their line; `flat` rings on an `axis`. | `ref-gates-in-a-row` |
| `trace-back` | Derived things link back to one source. | `iso` `plane`s with `link`s to an anchor of a `box`; `flat` `link`s to a marker. | `ref-shared-source` |
| `echo` / `match` | A form is rebuilt somewhere else (`echo`); the same position is marked on two surfaces (`match`). | `echo`: two `box` groups joined by `link`s between corresponding anchors. `match`: two `globe`s, a `source` and a `target` at the same `@lat,lon`, a bowed `link`. | `ref-twin-volumes` (`echo`), `ref-matched-records` (`match`) |
| `cross` | Two independent paths meet at one point. | Two `orbit`s with the same `through` and different `turn`, marked where they cross; two `iso` `ring`s or `line`s crossing at a marker. | `ref-crossing-controls` |
| `envelope` | Everything is measured against one limit; what exceeds it shows. | A `dotted` or `pale` ring or box as the limit, the measured things inside, the one outside marked. | no approved example yet |
| `gather` | Different things are tied to one reference. | Several `link`s from different parts to one `marker`; points on a globe linked to one point above it. | no approved example yet |
| `contain` | One form holds another and the inner one stays visible. | A `wire` or `ghost` `box` around a solid `box`; a `pale` ring around ink ones. | no approved example yet |
| `common-origin` | Everything that grows starts from the same point. | `flat` `lobe`s sharing a base; `link`s or `line`s fanning out from one anchor. | no approved example yet |

`echo` and `match` are two slugs for one idea; using both in the same family in one set is allowed by the validator but reads as one idea twice, so avoid it.

The four relations without an approved example are where new drawings are most needed and least proven. Draw them with extra care at the cover test, and say in the report that they have no approved example yet.

## Confusable titles and the swap test

The siblings of a title are, in this order: the titles the designer names in the brief ("Moderation, Accountability and Provenance sit on the same page"), the titles of earlier sets in `illustrations/`, and the titles of the reference scenes (`Accountability`, `Provenance`). Write them into the set's `siblings` list.

For each drawing, ask under which sibling it could also sit, and name the detail that prevents it. Write both into `confusable`, for example: "Accountability (surfaces tracing back to a source, as in `ref-shared-source`); here the layers share the block's footprint and stack straight above it, so they read as its own inside opened up." If no detail prevents the confusion, the idea is wrong for this title: replace it, do not explain it away.

## The set rule

- No two drawings in a set share both relation and family (the validator rejects it). Aim for different relations; a second family for the same relation is a weaker kind of variety. The one exception is variants the designer asks for ("3'ün iki varyantını yap"): they carry `variantOf` with the id of their base and keep its relation and family, because they are the same idea composed differently. Never use variants to fill a count of new ideas.
- No drawing repeats a reference: the same relation, family and the same part kinds and counts as a scene in `examples/references.json` or `examples/approved.json` is rejected. The same relation with a different composition is fine (rings on an axis instead of two gates); the studio's drawing under a new sentence is not. A scene with the same id as an approved one is that approved drawing itself, so the set it came from keeps rendering.
- The set reads as one hand: same pen, same density, same calm as the references beside it. One hand is not one stage: the globe's side (`pose`), the guide cube's lines (`container.lines`) and whether there is a cube at all change from drawing to drawing, chosen by each sentence. Three or more box scenes with the same cube, or three or more globes seen from the same side, are rejected.

## Worked example: Transparency

A title that is not in any trial, to show the whole path. The brief: **Transparency** — "We are open about how our models are built and tested." Siblings on the page: Provenance and Moderation; the reference titles (Accountability, Provenance) count as siblings too.

**1. Restate the sentence.** ElevenLabs lets anyone see, from outside, how each model is put together and how it is checked; nothing about the build is kept out of view. The words that carry it: *open* (visible from outside), *built* (the inside, the layers), *tested* (checks, stages).

**2. Five angles.**

| Question | Angle | Relation · family |
|---|---|---|
| Who acts, on what? | We open the model up: its layers lifted out in order, each the shape of the block. | `unfold` (new) · box |
| On what, seen how? | The casing is open wire; the core it holds stays in view. | `contain` · box |
| By which rule? | Every test result sits inside the same published limit. | `envelope` · flat |
| What stays? | Every stage of building and testing sits on one line, none covered by the next. | `sequence` · flat |
| What is prevented? | Nothing is out of sight: the half of the test that runs behind the model is drawn too. | `see-through` (new) · sphere |

**3. Confusable check against Provenance, Moderation and Accountability.**

- `unfold` · box. Accountability? Its reference `ref-shared-source` ties scattered surfaces to one source block with links. Here the layers have the block's own footprint, stack straight above it and have no links: the block's inside opened, not copies traced back. Provenance? Nothing is rebuilt elsewhere or matched on a second record. Moderation? Nothing passes a check. Keep.
- `contain` · box. Provenance? Its twin-volumes reference rebuilds a core in a second carrier; here there is one carrier and one core. Moderation? A casing could read as a cage that controls. Prevented by making the casing `wire` (it hides nothing) and the core solid and large: the point is that you see in. Keep, and avoid the /safety nested-cube proportions.
- `envelope` · flat. Moderation: "every output is measured against the same limit" is one of Moderation's own angles. No detail separates them. **Replace** it with a new angle from "what is left as evidence?": every released model grows from the same documented base point, lobes leaving one `source` marker (`common-origin` · flat).
- `common-origin` · flat (the replacement). Provenance? Provenance would mark one output and trace it back; here nothing is traced, all branches are shown at once from their start. Keep.
- `sequence` · flat. Moderation's checkpoint? Here there is no gate: the rings are the model's own stages, all drawn at the same weight, none covering another. Keep.
- `see-through` · sphere: one orbit around a globe, its back half drawn dotted, marked where it goes behind. Moderation would sweep or watch; here the emphasis is that the hidden half is shown. Provenance? No second record, no source marker. Keep.

Five different relation-and-family pairs: `unfold` · box, `contain` · box, `common-origin` · flat, `sequence` · flat, `see-through` · sphere.

**4. The first one, carried through.** Plan:

- Sentence: "The model's layers are lifted out of the block in order, each the same shape as the block it came from."
- Relation `unfold`, family box. Parts that matter: the core block and three planes with the block's footprint. The relation is made by the shared footprint and the even stacking.
- Composition: a dotted axis through the planes was tried first; the planes hid it completely, so it carried nothing and was removed (one-relation test). The stack was first centred on `x = y`, which put the block's front edge on the container's front edge (`items "core-edge-3" and "container-front-edge-1" run along each other`); it was moved sideways to `x − y = 0.2` rather than allowed (the overlap trap in `references/parts.md`).

The set file (only this scene, as it was checked):

```json
{
  "title": "Transparency",
  "text": "We are open about how our models are built and tested.",
  "siblings": ["Provenance", "Moderation", "Accountability"],
  "read": ["ref-shared-source", "ref-gates-in-a-row"],
  "scenes": [
    {
      "id": "layers-lifted",
      "name": "Layers lifted",
      "claim": {
        "en": "The model's layers are lifted out of the block in order, each the same shape as the block it came from.",
        "tr": "Modelin katmanları bloktan sırayla kaldırılmış; her biri geldiği blokla aynı biçimde."
      },
      "relation": "unfold",
      "family": "box",
      "space": "iso",
      "confusable": "Accountability (ref-shared-source: surfaces tied back to one source block by links); here the layers share the block's footprint and stack straight above it with no links, so they read as its own inside opened up, not as derived versions.",
      "parts": [
        { "kind": "container", "name": "container" },
        { "kind": "box", "name": "core", "at": [0.1, -0.1, -0.32], "size": [0.3, 0.3, 0.12] },
        { "kind": "plane", "name": "layer-1", "at": [0.1, -0.1, -0.07], "size": [0.3, 0.3] },
        { "kind": "plane", "name": "layer-2", "at": [0.1, -0.1, 0.16], "size": [0.3, 0.3] },
        { "kind": "plane", "name": "layer-3", "at": [0.1, -0.1, 0.39], "size": [0.3, 0.3] }
      ]
    }
  ]
}
```

`node <skill>/scripts/render.mjs scenes.json --shots`, run in the folder that holds this file, prints `scene layers-lifted: …/svg/layers-lifted.svg` and `previews: 1 written in …/png`. Looking at the preview with the title covered: a block with three sheets of the same footprint floating above it in an even stack, inside the guide cube. It reads as "the block, opened into its layers". Kept.
