# Parts

Everything a scene can contain, taken from the code in `scripts/spaces/iso.mjs`, `scripts/spaces/globe.mjs` and `scripts/spaces/flat.mjs`. Each of those files exports a `PARTS` table; when the renderer says `unknown option "x" (allowed: …)`, the list it prints is that table.

Read this file when you write a scene (step 4 of the workflow). You choose parts and numbers; the renderer owns stroke widths, colours, dot patterns, marker sizes and every projection. A scene never contains colours, widths, pixel paths or SVG.

## Contents

- How parts are written (shape, names, points, order, roles, `allow`, `--points`)
- The `iso` space: the overlap trap, `container`, `box`, `plane`, `gate`, `ring`, `line`, `link`, `axis`, `marker`
- The `globe` space: `globe`, `orbit`, `parallel`, `link`, `marker`, `note`
- The `flat` space: `ring`, `lobe`, `curve`, `line`, `link`, `axis`, `marker`
- Reference scenes, demos and `read` (options only references may carry)

## How parts are written

A part is a JSON object with a `kind`, an optional `name` and the options of that kind:

```json
{ "kind": "box", "name": "core", "at": [0, 0, -0.3], "size": 0.29 }
```

- **One space per scene.** `space` is `iso`, `globe` or `flat`, and `family` must match it: `iso` → `box`, `globe` → `sphere`, `flat` → `flat`.
- **Names.** Without a `name` a part is called `<kind>-<n>`, counting parts of that kind from 1 (`box-1`, `box-2`). Names may not contain dots or spaces (in `globe` scenes not `@` either), and each name is used once. Give every part that matters a name: names appear in error messages, in the SVG layer ids the designer sees in Figma, and in anchor references.
- **Points.** A point is either numbers in the space's coordinates or a string `"part.anchor"` that names an anchor of a part written earlier in the list. Prefer anchors: a link that says `"from": "core.top"` stays on the box when the box moves, and you never compute a projection yourself. In every space a `marker` has the anchor `at` (`"m.at"`), and an `axis` (in `iso` and `flat`) has `end-1` and `end-2`, the points of its two end dots, so later parts can start where a marker or an axis end sits.
- **Where a point lands.** `node <skill>/scripts/render.mjs <set> --check --points` (it works without `--check` too) prints, under each scene's line, one line per named point with its frame position, in the order of the parts, for example `  point core.top 230.00 190.14`. In `iso` that is every anchor, projected with the fixed view; in `flat` every anchor; in `globe` each globe's `centre`, each marker under its own name (`  point m 320.63 247.29` for a marker at `"a@30,40"` on a globe of `r` 130 in the frame centre) and each `link` end given as a globe point under `<link>.from` / `<link>.to`. Use it instead of rendering and reading coordinates out of the SVG.
- **Order is back to front.** Items are drawn in the order of the parts. A white face (role `face`) hides every stroke drawn before it whose path crosses it; nothing hides what comes later. Write what is behind first. The one exception is the `iso` `container`: it places its own pieces (see below), so write it first and forget about it.
- **Items.** Each part emits one or more named *items* (the strokes and dots in the SVG). The item names are listed with each kind below; you need them for `allow` and to understand error messages such as `items "core-edge-3" and "container-front-edge-1" run along each other`.
- **Roles, not styles.** Each item carries a role: `ink` (the subject, darker line), `pale` (describes a form: grid, guide, wire), `dotted` (what is not physically there: axis, link, trace, boundary, the hidden half of an orbit), `face` (white surface with an ink outline that hides what is behind), `source` (filled marker), `target` (hollow marker), `grid` (small dot), `label` and `value` (the two text tones of a data note). Some kinds let you choose the role; the others fix it.
- **`allow`.** A scene may list pairs of item names that are allowed to run along each other: `"allow": [["core-edge-3", "container-front-edge-1"]]`. Use it only when the coincidence is the point of the drawing (a reference does it once, where a block's front edge sits exactly on the guide cube's front edge). If you are tempted to add a pair to make an error go away, move the part instead.

A scene's `sketch` (the researchy look) names points by the same anchors, plus a few that exist for it (`container.o1`…`o6`, `box.near`, a gate's `c1`…`c4` and `h1`…`h4`, a line's `p1`…`pN`, a globe's `top`, `bottom`, `left`, `right`, `ne`…`nw`, `q1`…`q4`, a flat ring's `"ring@deg"`): `references/sketch.md`.

## The `iso` space

Isometric blocks and planes: the box family. Every part takes `name`.

**Coordinates.** Points are `[x, y, z]` in container units. The fixed view puts `[0, 0, 0]` at the frame centre (230, 263.5) and one unit is 183.4 frame units. On screen:

- `x` runs right and down (`[1, 0, 0]` lands at 388.8, 355.2);
- `y` runs left and down (`[0, 1, 0]` lands at 71.2, 355.2);
- `z` runs straight up (`[0, 0, 1]` lands at 230, 80.1).

The viewer looks from `+x, +y, +z`, so the faces you see are the top (`+z`), the right side (`+x`) and the left side (`+y`). The guide cube (`container`) spans −0.5 to 0.5 on every axis: a hexagon from x 71.2 to 388.8 and y 80.1 to 446.9 in the frame, which alone already meets the size rule.

Typical sizes in the reference scenes: a core block 0.19–0.29, guide cubes 0.48, planes 0.26 × 0.25, gates 0.67 × 0.63 with an opening of 0.34 × 0.31.

### The overlap trap

Read this before you place a box or a plane; it is the error that costs the most renders. In isometric view, two straight edges that run in the same direction land on the same screen line when they share one number:

- edges along `x` when their `y − z` is equal;
- edges along `y` when their `x − z` is equal;
- vertical edges (along `z`) when their `x − y` is equal.

If their extents overlap on that line by 7 frame units or more, the validator says `items "…" and "…" run along each other`. Values closer than about 0.007 count as equal (1.15 frame units apart).

The `container`'s edges are fixed, so these numbers are worth knowing by heart. Its three edges through the centre have 0, and its six outline edges have ±1:

| Edges along | Number | Through the centre: 0 | Outline: +1 | Outline: −1 |
|---|---|---|---|---|
| `x` | `y − z` | `container-front-edge-2` (centre to upper-left corner), `container-back-edge-2` (centre to lower-right corner) | `container-outline-4` (bottom to lower-left corner) | `container-outline-1` (top to upper-right corner) |
| `y` | `x − z` | `container-front-edge-3` (centre to upper-right corner), `container-back-edge-3` (centre to lower-left corner) | `container-outline-3` (lower-right corner to bottom) | `container-outline-6` (upper-left corner to top) |
| `z` | `x − y` | `container-front-edge-1` (centre to bottom), `container-back-edge-1` (centre to top) | `container-outline-2` (right side) | `container-outline-5` (left side) |

The two halves through the centre together cross the whole hexagon (apart from the short gaps where the back halves stop before the centre, see `container` below), so an edge with `y − z = 0`, `x − z = 0` or `x − y = 0` anywhere inside the container runs along a container edge: always along a front half or the outline, which are drawn after every part so no white face hides them, and along a back half wherever that back half is visible (a back half hidden under a white face is not flagged). The corner ticks lie on the same lines.

Where a part's edges are: a cube of size `s` centred on `[cx, cy, cz]` has edges along `x` at `y − z` = `cy − cz` and `cy − cz ± s`, along `y` at `x − z` = `cx − cz` and `cx − cz ± s`, and vertical edges at `x − y` = `cx − cy` and `cx − cy ± s`. A box centred on the origin, or on any point with `cx = cy`, `cx = cz` or `cy = cz`, therefore hits the container. A `plane` of size `[w, d]` at height `z` has edges along `x` at `y − z` = `cy ± d/2 − z` and edges along `y` at `x − z` = `cx ± w/2 − z`; it has no vertical edges.

The usual fix: shift the part by a few hundredths (0.03 is enough) along an axis that changes the number in question, for example `y` for an edge along `x`. Checked with the validator: a cube of 0.2 at `[0.2, 0.1, 0.1]` gives `items "b-edge-1" and "container-front-edge-2" run along each other`; at `[0.2, 0.13, 0.1]` it passes.

Stacked planes meet the same rule among themselves. Planes of one footprint `[w, d]` stacked straight up, spaced `d` apart in `z`, put the upper plane's front edge along `x` on the lower plane's back edge (they overlap when `w > d`); spaced `w` apart, the edges along `y` (when `d > w`). For example `[0.4, 0.2]` planes spaced 0.2 fail (`items "p0" and "p1" run along each other`), spaced 0.15 or 0.25 pass. Square planes spaced by their side only meet corner to corner, which passes but looks like a mistake. Keep the spacing clearly different from both sides, as the worked example in `references/meaning.md` does (0.3 planes, 0.23 apart).

### `container`

The dotted guide cube with ink corner ticks; the stage that gives box scenes their scale. One option besides `name`, `lines`: how the cube is drawn. `ticks` (default; dotted edges that stop short of the corners, ink corner ticks), `dotted` (all twelve visible lines dotted, corner to corner, no ticks), `solid` (the same lines as unbroken pale `guide` lines), `frame` (solid outline, dotted inner edges), `box` (solid outline and the three front edges, the three back edges dotted: a glass box) or `corners` (the eighteen ink ticks only). Anything else: `lines must be one of ticks, dotted, solid, frame, box, corners`. Vary it across a set (three or more box scenes with the same look are rejected). At most one per scene (`only one container is allowed`). It is not required: a tall or wide figure may do without it, and then has to meet the size rule on its own.

It places itself: its three back edges are drawn before every other part, and its outline, its three front edges and its ticks after every other part, whatever its position in the list. So write it first. The front edges run from the frame centre to the bottom, upper-left and upper-right corners and are drawn over everything. The back edges, to the top, lower-right and lower-left corners, stop short of the centre as in the studio's drawing: the one to the top 5 frame units short, the two lower ones 22 short. They end at (230, 258.5), (249.1, 274.5) and (210.9, 274.5).

Items (fixed names, whatever the part is called): `container-back-edge-1`…`3` (dotted), `container-outline-1`…`6` (dotted), `container-front-edge-1`…`3` (dotted; `-1` is the vertical one below the centre), `container-tick-1`…`18` (ink).

```json
{ "kind": "container", "name": "container" }
```

### `box`

A block. Options:

- `at`: centre point; default `[0, 0, 0]`.
- `size`: required. A positive number (a cube) or `[sx, sy, sz]` of positive numbers (`size must be a positive number`).
- `look`: `solid` (default; white faces that hide what is behind, ink edges), `wire` (pale outline plus all six inner edges, the three hidden and the three near ones; hides nothing, and a solid part listed after it hides the inner ends of the near edges), `ghost` (dotted outline and the three near edges, dotted too; hides nothing), `glass` (ink outline and the three near edges, the three hidden edges dotted; hides nothing: a see-through box with something inside it).
- `edges`: only in a reference scene, and only on a ghost box: `false` leaves the three near edges out, for the one approved drawing that draws them itself as links to a core inside. In your own scenes a ghost box is always whole (`edges is only allowed in a reference scene`).

Anchors: `centre`, `top`, `bottom` (centre of the top and bottom faces), `left` (centre of the `+y` face), `right` (centre of the `+x` face), and the six outline corners `o1` (top), `o2` (upper right), `o3` (lower right), `o4` (bottom), `o5` (lower left), `o6` (upper left).

Items: `<name>-body` (role `face` for solid, `pale` for wire, `dotted` for ghost, `ink` for glass; a glass box adds `<name>-edge-1`…`3`, ink, from the near corner, and `4`…`6`, dotted, from the far corner, and allows its own pairs like a wire box) and, for solid and ghost, `<name>-edge-1`…`3` (the inner edges from the near corner to `o6`, `o2`, `o4`: ink for solid, dotted for ghost). A link that starts at a box's `centre` runs along one of them; join boxes corner to corner instead. A wire box has `<name>-edge-1`…`6`, all pale: `1`…`3` from the far corner to `o1`, `o3`, `o5`, and `4`…`6` from the near corner to `o2`, `o4`, `o6`. In a cube both corners fall on the centre, so the six edges are spokes from it. In a wire box with two equal sides and a longer third (for example `[0.84, 0.3, 0.3]`) one near edge falls on a hidden edge. That is the projection, not a mistake: a wire box allows every pair of its own items, so it is not an overlap error (the box's items against other parts' items are still checked).

```json
{ "kind": "box", "name": "core", "at": [0, 0, -0.32], "size": [0.3, 0.3, 0.12] }
```

### `plane`

A flat horizontal sheet (constant `z`). Options:

- `at`: centre; default `[0, 0, 0]`.
- `size`: required, `[w, d]`: extent along `x` and along `y`, both positive.
- `look`: `solid` (default; a white face that hides what is behind it), `wire` (the same outline as a pale line, no face, hides nothing: a floor, a level that is there but not the subject) or `ghost` (the same outline as a dotted closed line, no face, hides nothing: a level, a slot or a place where something is not, or no longer, there). A ghost plane does not count for the 35% hidden-part rule; like every part, it is still rejected when nothing of it is visible (`part "…" is hidden: nothing of it is visible`).

Anchors (the same for both looks): `centre`, `c1`…`c4` (corners at `−x−y`, `+x−y`, `+x+y`, `−x+y`; `c1` is the top corner on screen, `c3` the bottom one). Item: `<name>` (role `face` for solid, `dotted` for ghost).

```json
{ "kind": "plane", "name": "surface-1", "at": [-0.17, 0, 0.4], "size": [0.26, 0.25] }
```

```json
{ "kind": "plane", "name": "slot", "at": [0.12, -0.1, -0.2], "size": [0.3, 0.3], "look": "ghost" }
```

### `gate`

An upright frame with a rectangular opening: a white face with a hole, so what stands behind it shows through the opening only. Options:

- `at`: centre of the frame; default `[0, 0, 0]`.
- `size`: required, `[w, h]`: outer width and height, both positive.
- `opening`: required, `[w, h]`: size of the hole, positive and smaller than `size` both ways (`opening must be smaller than size in both directions`).
- `drop`: how far the opening's centre sits below the frame's centre; default `0`. The opening must stay inside the frame: `|drop|` less than `(size[1] − opening[1]) / 2` (`drop must keep the opening inside the gate: …`).
- `axis`: the direction of passage, `x` (default; the frame stands across `y`) or `y` (the frame stands across `x`).

Anchors: `centre`, `opening` (centre of the hole). Item: `<name>` (face).

```json
{ "kind": "gate", "name": "gate-1", "at": [-0.19, 0, 0], "size": [0.67, 0.63], "opening": [0.34, 0.3], "drop": 0.015 }
```

### `ring`

A circle in 3D, seen in isometric (an ellipse on screen). Options:

- `at`: centre; default `[0, 0, 0]`.
- `r`: required, radius in container units, positive.
- `normal`: the axis the ring is perpendicular to, `z` (default; a flat ring), `x` or `y` (upright rings).
- `role`: `ink` (default), `pale` or `dotted`.

Anchor: `centre`. Item: `<name>` (closed curve; a ring never hides anything).

```json
{ "kind": "ring", "name": "orbit", "at": [0, 0, 0.1], "r": 0.35, "role": "pale" }
```

### `line`

A straight line or polyline through points. Options:

- `pts`: required, 2 to 200 points (`[x, y, z]` or anchors). Two points that land on the same frame point are an error (`the two points of pts are the same point`).
- `role`: `ink` (default), `pale` or `dotted`.
- `closed`: `true` joins the last point to the first; default `false`.

Anchors: `p1`…`pN`, its points in order. Item: `<name>`.

```json
{ "kind": "line", "name": "edge", "pts": ["core.o1", [0.3, -0.3, 0.45]], "role": "pale" }
```

### `link`

A dotted connection between two points: a trace, a tie back to something. Options: `from`, `to` (both required, not the same point: `from and to are the same point`). Item: `<name>` (dotted).

```json
{ "kind": "link", "name": "link-1", "from": "surface-1.centre", "to": "core.top" }
```

### `axis`

A dotted line with a small dot at each end: a path things travel along or line up on. Options: `from`, `to` (both required, not the same point). Anchors: `end-1` (`from`) and `end-2` (`to`). Items: `<name>` (dotted), `<name>-end-1` and `<name>-end-2` (grid dots).

```json
{ "kind": "axis", "name": "spine", "from": [0.3, -0.3, -0.45], "to": [0.3, -0.3, 0.45] }
```

### `marker`

A dot. Options:

- `at`: required point.
- `type`: required, `source` (filled, full size), `target` (hollow, full size) or `grid` (small filled dot).

Anchor: `at` (`"source.at"`), so a link can start at the marker. Item: `<name>`. A scene holds at most one `source` and one `target`.

```json
{ "kind": "marker", "name": "source", "at": "core.top", "type": "source" }
```

## The `globe` space

**Seen from another side.** A globe scene may carry `pose` beside `parts`: `{ "roll": -35, "tilt": 30 }`, either key or both, in degrees. It turns the grid, and every point given as latitude and longitude with it; outlines stay where `at` and `r` put them. `tilt` (−40 to 70; 16 when left out) tips the north pole toward the viewer: near 0 the equator is a straight line across, near 70 you look down on the pole. `roll` (−60 to 60; 18 when left out) leans the pole to the right, negative to the left. A point on the far side cannot carry a marker or a link end, so after changing the pose run `--check --points`. Three or more globe scenes in a set with the same pose are rejected. `pose` is not `view` (the last section), which only reference scenes may use.

Globes in mild perspective: the sphere family. Every part takes `name` (no dots, spaces or `@`).

**Coordinates.** Frame points are `[x, y]` in the 460 × 527 frame: `x` right, `y` down, centre (230, 263.5). The camera is fixed (focal 836, grid rolled 18° clockwise and tilted 16° toward the viewer), and that is how a globe is seen unless the scene turns it with `pose` (next paragraph).

**Points on a globe.** Besides `[x, y]`, `"name.centre"` and a marker's `"name.at"`, a point can be written on a globe written earlier:

- `"a@lat,lon"`: on the surface of globe `a`. It must face the viewer (`… is on the far side of globe a` otherwise).
- `"a@lat,lon,radius"`: above the surface, `radius` globe radii from the centre (at least 1). It must not be hidden behind the globe.

Latitude 0 is the equator, positive latitudes go up. Longitude 0 faces the viewer and sits a little below the outline's centre (the grid is tilted toward you); positive longitudes go right. On the equator longitudes from about −80 to 80 face you; at latitude −60 only about −30 to 30 does, and below about −70 nothing does, while the north pole is in view. Grid crossings are good places for meaning: the open grid crosses at latitudes −34, 0, 34 and longitudes `turn` −60, `turn`, `turn` + 60.

Typical sizes in the reference scenes: one globe of `r` 158 filling the frame, or two globes of `r` 101.5 and 65 side by side.

### `globe`

A sphere: a white face that hides what is behind it, with a pale latitude–longitude grid and small grid dots. Options:

- `at`: required, the centre of the outline: `[x, y]` in the frame, or a point string, typically a point of an earlier globe (`"s@15,60,1.5"`): a small globe placed on or above a larger one, centred exactly there. The far-side rule applies to that point like to any other.
- `r`: required, radius of the outline in frame units.
- `lines`: `open` (default; latitudes −34, 0, 34 and three meridians 60° apart), `fine` (latitudes −52, −25, 0, 25, 52 and four meridians 45° apart) or `none` (outline only).
- `turn`: rotates the fan of meridians, in degrees of longitude; default `0`.
- `lats`, `step`, `count`: measured grid of a reference drawing; only reference scenes may use them (see the last section).

Grid dots sit only where a latitude meets one of the fan's meridians, on the side facing you; the meridians' back halves get none.

Anchor: `centre` (the frame point `at` gave). Items: `<name>-face` (face), `<name>-lat-<k>` and `<name>-mer-<k>` (pale; a line broken by the outline continues as `<name>-lat-<k>-2` and so on), `<name>-dot-<i>-<j>` (grid; latitude `i`, meridian `j`, both counted from 1). The grid lines and their own face are allowed to touch; you never list them in `allow`. A globe is a faced part: when later globes leave less than 35% of its outline and grid visible, it is rejected (`part "…" is hidden`), and a later globe in front of its grid dots hides them (`item "a-dot-2-2" is hidden under the white face "b-face"`); a globe drawn in front of another is best given `lines: "none"` on the one behind, or moved aside.

```json
{ "kind": "globe", "name": "a", "at": [154, 263.5], "r": 101.5, "turn": -22 }
```

```json
{ "kind": "globe", "name": "moon", "at": "s@40,50,1.6", "r": 30, "lines": "none" }
```

### `orbit`

A circle around a globe that passes over one point of it, like a ring of control around the sphere. The part in front of the globe is pale; the part behind it is dotted. Options:

- `on`: required, the name of a globe written earlier.
- `r`: radius in globe radii; default `1.14`.
- `through`: required, `[lat, lon]`: the direction the circle passes over. It cannot be a pole.
- `turn`: degrees the circle is turned about that direction; default `0`. Two orbits with the same `through` and `r` but different `turn` cross exactly above that point, at `"globe@lat,lon,r"`.

Items: `<name>-front` (pale) and `<name>-back` (dotted), with `-2`, `-3` for further pieces.

```json
{ "kind": "orbit", "name": "orbit-1", "on": "s", "r": 1.14, "through": [10, 40], "turn": 0 }
```

### `parallel`

A latitude ring on a globe: a band, a level, a line everything on the surface is measured against. It is drawn on the surface where it faces the viewer, with the same visibility rule as the grid lines, so on the fixed view it is an arc across the front; only latitudes above about 87 close into a full ring, and below about −61 nothing of it faces you (`lat -80 is on the far side of globe a`). Options:

- `on`: required, the name of a globe written earlier.
- `lat`: required, the latitude in degrees, strictly between −90 and 90.
- `role`: `ink` (default), `pale` or `dotted`.

Items: `<name>`, with `-2`, `-3` for further pieces as the grid lines have. Each is allowed to touch its globe's own face, like the grid lines; you never list it in `allow`. A parallel on one of the globe's grid latitudes (−34, 0, 34 for `open`; −52, −25, 0, 25, 52 for `fine`) runs along that grid line and is rejected (`items "a-lat-2" and "eq" run along each other`): choose another latitude, or give the globe `lines: "none"`.

```json
{ "kind": "parallel", "name": "band", "on": "a", "lat": 17 }
```

### `link`

A dotted connection. Options: `from`, `to` (required, not the same point: `from and to are the same point`) and `bow`: `0` (default) is straight; a positive number bends the link upward on the frame by about `bow` times its length (a reference uses 0.16). Item: `<name>` (dotted).

```json
{ "kind": "link", "name": "match", "from": "a@14.75,30.67", "to": "b@14.75,30.67", "bow": 0.16 }
```

### `marker`

A dot. Options: `at` (required), `type` (required: `source`, `target` or `grid`). Anchor: `at`, the marker's frame point (`"source.at"`). Item: `<name>`. At most one `source` and one `target` per scene.

```json
{ "kind": "marker", "name": "source", "at": "a@14.75,30.67", "type": "source" }
```

### `note`

The only text a drawing may carry: a small data note on a pale leader line. Draw one only when the designer asks for it and gives the text; at most one per scene. Options:

- `at`: required, the point the leader ends at.
- `lines`: required, one to three `[label, value]` pairs of strings, e.g. `[["Accuracy:", "99.9%"]]`.
- `top`: frame `y` where the leader starts and the first row sits; default `75.6`.
- `side`: `left` (default; text to the left of the leader) or `right`.

Items: `<name>-leader` (pale), `<name>-label-<k>` (label), `<name>-value-<k>` (value). Text is left out of the size rule, but each text must lie inside the frame margin (x 14 to 446), its width estimated as 0.55 × 7.6 = 4.18 per character, and a label must fit its 48-unit column: about 11 characters (`note "n", line 2: label "…" is about 54.3 wide; its column holds 48`).

```json
{ "kind": "note", "name": "note", "at": "s@10,40,1.14", "lines": [["Response:", "< 5 mins"]], "side": "right" }
```

## The `flat` space

Flat rings, ellipses and lobes: the flat family, from the /safety drawings. Every part takes `name`. No approved concept drawing uses this space yet; `examples/demos.json` shows its parts.

**Coordinates.** Points are `[x, y]` in the frame: `x` right, `y` down, 460 × 527, centre (230, 263.5). Angles (`turn`) are degrees clockwise. The demo sizes: rings with radii from 168 × 71 down to 97 × 42 stacked on a vertical axis from y 70 to 460; lobes 150 long and 80 wide.

### `ring`

A circle or ellipse. Options:

- `at`: required centre.
- `r`: required, a number (circle) or `[rx, ry]` (ellipse).
- `turn`: rotation in degrees clockwise; default `0`.
- `role`: `ink` (default), `pale`, `dotted` or `face` (a white disc that hides what is behind it).

Anchors: `centre`, `top`, `bottom`, `left`, `right` (the ends of the two radii, turned with the ring). Item: `<name>`.

```json
{ "kind": "ring", "name": "ring-1", "at": [230, 205], "r": [168, 71], "role": "ink" }
```

### `lobe`

A petal: an open curve that leaves its base point and comes back to it. Lobes that share a base meet in one point. Options:

- `at`: required, the base point.
- `length`: required, from base to tip.
- `width`: required, the widest span across.
- `turn`: degrees clockwise; `0` (default) points the tip straight up.
- `role`: `ink` (default), `pale` or `dotted`. A lobe never hides anything.

Anchors: `base`, `tip`. Item: `<name>` (open curve).

```json
{ "kind": "lobe", "name": "lobe-2", "at": [230, 280], "length": 150, "width": 80, "turn": 120 }
```

### `curve`

A smooth curve through points. Options: `pts` (required, 2 to 200 points), `closed` (default `false`), `role` (`ink` default, `pale`, `dotted`). Item: `<name>`.

Give only the turning points: the curve passes smoothly through them, and the item carries samples of that same curve (8 per span between your points), so what is validated is exactly what is drawn. The SVG path runs through all those samples, so in Figma a curve carries about eight times as many anchor points as you gave; where a `ring`, `lobe` or `line` can make the shape, prefer it.

```json
{ "kind": "curve", "name": "trace", "pts": [[80, 400], [150, 360], [230, 345], [310, 360], [380, 400]], "role": "dotted" }
```

### `line`

Straight segments through points. Options: `pts` (required, 2 to 200; two that coincide are an error), `closed` (default `false`), `role` (`ink` default, `pale`, `dotted`). Anchors: `p1`…`pN`. Item: `<name>`.

```json
{ "kind": "line", "name": "limit", "pts": [[60, 120], [400, 120]], "role": "pale" }
```

### `link`

A dotted connection. Options: `from`, `to` (required, not the same point). Item: `<name>` (dotted).

```json
{ "kind": "link", "name": "tie", "from": "ring-1.right", "to": "ring-2.right" }
```

### `axis`

A dotted line with a small dot at each end. Options: `from`, `to` (required, not the same point). Anchors: `end-1`, `end-2`. Items: `<name>`, `<name>-end-1`, `<name>-end-2`.

```json
{ "kind": "axis", "name": "axis", "from": [230, 70], "to": [230, 460] }
```

### `marker`

A dot. Options: `at` (required), `type` (required: `source`, `target` or `grid`). Anchor: `at`. Item: `<name>`.

```json
{ "kind": "marker", "name": "target", "at": "ring-1.right", "type": "target" }
```

## Reference scenes, demos and `read`

The two studio globe drawings were drawn with slightly different cameras and grids. To reproduce them exactly, a scene marked `"reference": true` may carry `view` (`{ "origin": [x, y], "focal", "roll", "tilt" }`) and, on a `globe`, `lats` (list of latitudes), `step` (degrees between meridians) and `count` (number of meridians, 1 to 12). `view` must hold exactly those four keys, with numbers and a positive `focal` (`view must be an object with numbers origin [x, y], focal (positive), roll and tilt`). A normal set rejects all of them (`view is only allowed in a reference scene`, `part 1 (a): lats is only allowed in a reference scene`): new drawings always use the one fixed view and the `open` or `fine` grid, so that every set looks drawn by the same hand.

Scenes marked `"reference": true` or `"demo": true` are only accepted with `--examples`, and they need no `confusable`. With `--examples` a file may also hold any number of scenes (none included), and the set rules on relation-and-family pairs, `variantOf` and repeated references do not apply: the example files are a collection, not a set of ideas for one title.

A set's `read` may list the ids of references (`examples/references.json`, `examples/approved.json`) and of part demos (`examples/demos.json`); an id that is neither is an error. Demos never take part in the "repeats a reference" rule.
