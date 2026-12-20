LSG-STYLE(5)                   File Formats                   LSG-STYLE(5)

# NAME

style - CSS for nodes and lines

# FILES

    client/src/styles/nodes/character.css   one file per node type
    client/src/styles/nodes/location.css
    client/src/styles/edges.css             all lines
    client/src/styles/nodes/_common.css     states any node can have (.is-mentioned)

# HOW IT WORKS

Canvas cannot read CSS, so `readStyle(classes, defaults)` puts the classes on a
hidden element and reads the custom properties they resolve to.
A node gets `t-<type> is-<state>`; a line gets `e-<tone>`.

Variables are scoped by class, so `--fill` on `.t-character` and `--fill` on
`.t-location` never meet. Changing `edges.css` cannot touch a node.

# NODE VARIABLES

    --fill    colour             --ring   outline colour (status colour)
    --size    radius, px         --shape  a name or a spec, see SHAPES
    --alpha   0..1               --glow   shadow blur, px
    --label   text colour        --dash   ring dash, e.g. `4 3` (0 = solid)

# SHAPES

    circle square diamond hex triangle pentagon octagon star cross
    ngon(N)  ngon(N, ROT°)       regular polygon, 3..24 sides
    star(N)  star(N, INNER)      N points, inner radius 0.2..0.9 (default 0.5)
    poly(x y, x y, ...)          any outline, corners in -1..1, y grows downwards

A shape is written in the type's own rule (`.t-crown{--shape:star(7, 0.4)}`), so a new
shape needs nothing registered anywhere. Something that is not a shape is drawn as a circle.
In the app: **+ New type**, or a type's *Look*, then *your own…* in the shape list (it
shows a preview and says when the spec is not a shape). `shapePoints` in core does the
parsing; the canvas only draws the points.

# READY-MADE STATES

At the end of `character.css`:

    .t-character.is-alive       { --ring: #3ecf8e; }
    .t-character.is-dead        { --ring: #e5484d; --fill: #4a3a3f; }
    .t-character.is-unconscious { --ring: #f5a524; }

A `status` event with `set: { state: "dead" }` adds `is-dead`. To add a state,
copy a line and rename it. Nothing else changes.

# EDGE VARIABLES

    --stroke  --width  --dash (0 = solid)  --label

    .e-friendly  .e-hostile  .e-neutral     relations
    .e-contains  .e-clone  .e-event         structure

# ADDING VARIABLES FROM THE GUI

The **Style** panel writes `types[type].vars[scope][key]`, which becomes one rule:

    .t-character{--glow:18}
    .t-character.is-dead{--ring:#222}

It can only touch that type (and that state). Any variable you add is read into
the node's `style` object, so a custom renderer can use it; fill, ring, size,
shape, alpha, glow and label are drawn by default.

# A NEW TYPE

While linking a line, press **+ New type** among the kinds (or find it under *How each kind looks* in the Details tile when nothing is chosen): give it a name (Alien), optionally a type
to be based on, and a look (shape, fill, ring, size). Based on a type, the form starts
from that type's current look, and the new type also gets that type's state colours
(alive / dead / unconscious) so they do not have to be made again. It also inherits the
base type's fields and default state. The type gets its own rule and nothing else:

    .t-alien{--fill:#33cc33;--ring:#4a4e63;--size:14;--shape:hex}
    .t-alien.is-dead{--fill:#4a3a3f;--ring:#e5484d}

It is saved in the database (types collection) and applies at once; the composer
gets an **Alien** button, the entity editor offers it as a type.

**CSS file for this type** (under the variables) shows the same rules as a file and
downloads it as `alien.css`. To keep it in the code as well, save it as
`client/src/styles/nodes/alien.css` and import it in `index.css`; the rules are the
same, so nothing changes. **Delete type** is refused while entities or other types use
it (the server answers 409, as for entities).

Without the GUI: add the type to `data/types.json` (`"extends": "character"`) and write
`styles/nodes/alien.css` with `.t-alien { ... }` by hand.
