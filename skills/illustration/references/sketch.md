# The sketch layer

The researchy look: the drawing shown together with how it is constructed. Thin pale lines run through real points of the figure and out to the edges of the frame, a small dot sits on the corners and centres they pass, and a few small numbers measure the figure (`*1`, `*2`, `30°`, `1 2 3`). The studio calls it flat, numbery, researchy; in the Figma file the two looks are the sections "Low Complexity" (the figure alone) and "High Complexity" (the figure with its sketch).

Read this before writing a scene's `sketch`. Every reference in `examples/references.json` and every demo in `examples/demos.json` carries one, across all three spaces (`iso`, `globe`, `flat`); twelve of the references are the studio's own researchy sheet, rebuilt part for part. Render them with `--examples --shots` and look at them. The figure is written first, exactly as for a plain drawing, and has to pass every rule on its own; the sketch is added to a drawing that already says its sentence.

## Contents

- When a set gets a sketch
- How it is written
- Points a sketch may name
- Choosing the lines
- Choosing the dots
- Choosing the numbers
- What the validator checks
- The look in numbers

## When a set gets a sketch

Always: it is the house style. Leave it out only when the designer asks for plain drawings ("sade", "plain", "low complexity", "çizgisiz"). A set is one look: either every drawing has a `sketch` or none has.

The same set renders both ways. `--plain` leaves the sketch out, so the designer gets the low and the high version of one drawing from one scene:

```bash
node <skill>/scripts/render.mjs illustrations/moderation/scenes.json --shots                       # with the sketch
node <skill>/scripts/render.mjs illustrations/moderation/scenes.json --plain --out <dir>/plain     # the figure alone
```

## How it is written

`sketch` is a field of the scene, beside `parts`:

```json
"sketch": {
  "lines": [
    ["gate-1.opening", "gate-2.opening"],
    ["gate-1.c1", "gate-2.c1"],
    ["gate-1.c2", "v"],
    ["core.top", 30]
  ],
  "dots": ["gate-1.c*", "gate-2.c*", "piece.o*", "piece.near"],
  "labels": [
    { "at": "gate-1.c1", "text": "1", "side": "n" },
    { "at": "piece.top", "text": "*1", "side": "c" },
    { "at": ["gate-1.c3", "gate-2.c3"], "text": "*2", "side": "s" },
    { "at": "piece.o4", "text": "30°", "side": "se" }
  ]
}
```

- **`lines`**, at most 14. Each is a point and a way to go: `[point, point]` (the line through both), `[point, "v"]` (vertical), `[point, "h"]` (horizontal) or `[point, degrees]` (counter-clockwise from the horizontal as seen: `30` and `-30` are the two floor directions of the `iso` space). The renderer runs every line to the edges of the frame, draws it behind the figure, so white faces cover it, and opens it where a label sits.
- **`dots`**, at most 30. Each is a point. `"core.o*"` is every numbered anchor of that name (`o1`…`o6`) that is not behind a later face: the corners you can see. A point named one by one that is behind a face is an error, not skipped.
- **`labels`**, at most 6. `at` is a point, a pair of points (the label sits at their middle: the place for a length) or `[x, y]` in frame units (for an angle, which sits where two lines meet; find the place with `--points`). `side` is where the text goes from that point: `n`, `ne`, `e`, `se`, `s`, `sw`, `w`, `nw`, or `c` for on the point itself (a number in the middle of a white face). Default `ne`. `text` is a measure and nothing else: an optional `*`, `×`, `+`, `-`, `<`, `>` or `≈`, a number, an optional `°` or `%`.

A point in `lines` and `dots` is always a reference, never raw coordinates: a construction line that passes through nothing of the figure is decoration.

## Points a sketch may name

Every anchor `references/parts.md` lists for a part, and these, which exist for the sketch (`--check --points` prints where each lands):

| Space | Part | Anchors |
|---|---|---|
| `iso` | `container` | `centre`, `o1`…`o6` (its outline: top, right-top, right-bottom, bottom, left-bottom, left-top) |
| `iso`, `flat` | `line` | `p1`…`pN` (its points, in order) |
| `iso` | `box` | `near` (the corner toward the viewer, where its three inner edges meet), beside `centre`, `top`, `bottom`, `left`, `right`, `o1`…`o6` |
| `iso` | `plane` | `centre`, `c1`…`c4` |
| `iso` | `gate` | `c1`…`c4` (its corners), `h1`…`h4` (the corners of its opening), beside `centre`, `opening` |
| `flat` | `ring` | `centre`, `top`, `bottom`, `left`, `right`, and any point of its outline as `"ring@deg"` (degrees counter-clockwise from its right end: where two circles cross, say) |
| `flat` | `lobe`, `axis`, `marker` | `tip`, `base`; `end-1`, `end-2`; `at` |
| `globe` | `globe` | `centre`, `top`, `bottom`, `left`, `right` (where the outline is tallest and widest), `ne`, `se`, `sw`, `nw` (the outline at 45°), `q1`…`q4` (the corners of the square that holds the outline, from the top left, clockwise), and any point on it as `"a@lat,lon"` |
| `globe` | `marker` | `at` |

## Choosing the lines

A construction line answers "how was this placed?". Draw the ones a draughtsman would have needed, three to eight of them:

- **The line the sentence runs along**: the axis through the openings a piece passes, the line from a copy back to its source, the direction something moved.
- **What lines up**: the line through the matching corners of two things that are the same, the level two things share, the vertical through a centre that others hang from.
- **What bounds a round form**: the two verticals and two horizontals its outline touches, and the horizontal and vertical through its centre; add the two diagonals only when the square they cross is the point.
- **One family first**: in `iso`, the lines follow the three directions of the space (`v`, `30`, `-30`); one line across them (a diagonal of a face) is an accent, four are a tangle. In `flat`, horizontals through centres and verticals through the widest points.

Leave out a line that only repeats an edge of the guide cube, two lines less than a few units apart, and any line you cannot name the reason for. When the frame fills with lines the figure is lost: the figure still has to be the first thing seen.

## Choosing the dots

Dots mark where lines and figure meet: the visible corners of the bodies the lines pass (`"piece.o*"`, `"piece.near"`), the centres a line is drawn through, the points where a round outline is touched. Not every corner of every part: a part no line passes needs none.

## Choosing the numbers

A number has to be true of the drawing, and the reader should be able to check it with a ruler.

- **Multiples**: pick the unit, mark it `*1`, and give the others as multiples of it: a gate four and a half times the piece is `*4.5`; a guide box twice its core is `*2`. Work the number out from the parts' sizes, never by eye; round to two digits.
- **Angles**: `30°` once in an `iso` drawing, at a corner where a floor line leaves the horizontal; in a flat or globe drawing the real angle between two of your lines.
- **Counts**: `1`, `2`, `3` on things that repeat, in the order the sentence reads them.
- **The number the sentence is about** comes first: when the drawing says one thing was moved aside, measure the move; when it says two things match, give both the same number.

Three to six labels. Put each beside its point on the side with nothing there; the validator rejects a label that touches a line of the figure. A length sits at the middle of what it measures (`"at": [point, point]`); a number that belongs to a face sits on it (`"side": "c"`).

## What the validator checks

Each message starts with `scene <id>, sketch:` (while the sketch is read) or `scene <id>: sketch:` (after).

| Message (abridged) | Usual fix |
|---|---|
| `lines holds N; at most 14` (also `dots`, 30, and `labels`, 6) | Keep the lines you can give a reason for. |
| `line N: a point is named by a reference` | Name an anchor; a line through nothing is decoration. |
| `"x.y" is not an anchor of this scene` | Read the anchors with `--check --points`. |
| `lines N and M are the same line` | Drop one. |
| `dot N: "x.o3" is behind "…"; a corner that cannot be seen gets no dot` | Drop it, or use `"x.o*"`, which leaves hidden corners out. |
| `label N: text "…" is not a measure` | A number: `*2`, `30°`, `50%`, `3`. Words stay out of the drawing. |
| `label "…" sits on a line of "…"` / `sits on a dot` / `labels "…" and "…" overlap` | Another `side`, or another point. |
| `label "…" runs outside the frame margin`, `a dot at (x, y) is outside the frame margin` | Move it inward. Only the construction lines reach the frame's edge. |

The rules of `references/style.md` are checked on the figure alone: construction lines do not count for the frame margin, the size, the overlap rule or the marker clearance, and a sketch cannot make a hidden part visible or a small drawing large enough.

## The look in numbers

| | Value |
|---|---|
| Construction line | `#D3D3D3`, width 0.65, edge to edge of the frame, behind the figure |
| Dot | diameter 3, filled `#7B7B7B`, above the figure |
| Number | 8.5, `Inter, 'Helvetica Neue', Arial, sans-serif`, `#7B7B7B` |
| Room for a number | construction lines stop 2.5 short of its box |
| Layers in the SVG | `construction` (first), `anchors` and `labels` (last) |
