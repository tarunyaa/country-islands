# Native interaction foundation assets

`src/content/early/rooms.generated.ts` exports `adventureRooms` for
`Early/Museum`, `Early/Jamestown` and `Early/Pit`, and `pigItemIcon` for inventory.
The browser loads SVG artwork and TypeScript geometry. These assets execute no
SWF, ActionScript, Flash emulation or Ruffle at runtime.

Reproduce with the preserved AS2 library and JPEXS FFDec 26.5.0:

```sh
JAVA=/path/to/java FFDEC_JAR=/path/to/ffdec.jar python3 tools/adventure-extract.py
python3 tools/adventure-extract.py --check
```

The generator pins all four input SWF hashes. `public/assets/early/provenance.json`
records these hashes, the source-map hash, FFDec JAR hash, SVG hashes, geometry
counts and deliberate exclusions. `--check` works without Java or the source
library: it verifies the hashes, geometry counts, connected return exits and SVG
internal references, and rejects external dependencies or executable SVG nodes.
It is an asset integrity check, not a full gameplay parity test.

## Source artwork and placement

The three room backgrounds are original authored vector symbols, with Museum
paintings embedded as data images. Artwork is normalized to source world
coordinates by removing FFDec's export-bounds translation. The generated layers
retain source room dimensions and rendering order. Village backdrop scaling is
0.88, matching the existing source backdrop conversion; camera parallax is 0.8.
Rooms retain their original camera limits and separate baseGround values.

NPCs and pickups are separate SVGs, never painted into the background:

| Entity | Source | Placement / registration |
| --- | --- | --- |
| Pig Owner | Jamestown sprite82, frame1, original settler3 placement color matrix | (2020, 807.5), original 0.23999023 scale |
| Museum Guide | Jamestown sprite82, frame1, reused for this new foundation role | (109.2, 767), original pixel NPC scale |
| Pig pickup | Pit sprite17 `_item6`, frame1 | (918, 1685), original scale |
| Pig inventory icon | item6.swf shape6 | Original pig card illustration, separate from its card border/text |

Sprite dimensions and origin offsets come from FFDec's authored export bounds.
The source pixel settler's empty, stopped eyelid frame emits a dangling FFDec SVG
reference; the generator removes only that known empty placement. The owner’s
source color-matrix filter is preserved as a standard self-contained SVG filter.

The Museum's actual NPC cast is assembled dynamically from char.swf costumes
(Leonardo, Van Gogh, Rat and the conditional Curator). Those costumes are not
converted here. The pixel Museum Guide is an explicit new role using original
artwork, rather than an asserted restoration of that cast. NPC animation and
dialogue orchestration are also outside this static export.

## Geometry and routes

Collision polygons come from source filled straight-edge records, transformed
by their placement matrices. Authored stroked line segments define platform and
ground surfaces; roof tip triangles retain their source hit polygon rather than
being replaced by their bounding rectangle. The small two-piece convex seam is
merged into its convex outline. Native wall handling currently uses the original
transformed AABB; polygon and rotation are retained for inspection and future
handlers. Geometry recovery is separate from proving every source collision
handler's behavior.

| Room | Platforms | Walls | Climb regions |
| --- | ---: | ---: | ---: |
| Museum | 2 static | 2 | 0 |
| Jamestown | 41 static | 6 | 3 |
| Pit | 16 static + 2 frozen moving ledges | 3 | 3 |

The two Pit moving ledges use their authored initial placement for both art and
collision in this bounded foundation. Their motion is not ported. Pit spiders,
damage and ceiling handlers are omitted. The village ship, reward NPC, flag,
bucket and three source-disabled ship hit clips are omitted. This is a reusable
interaction foundation with a partial pig recovery quest, not a complete island.

Only connected source returns to Main Street are enabled:

| Room | Return spawn in `Early/City2` |
| --- | --- |
| Museum | (428, 1220) |
| Jamestown, skipping the ad transit room | (3130, 1220) |
| Pit | (738, 1220) |

The exact source exit regions and approach registrations are retained. Entry
spawns are Museum (615,740), Jamestown (30,800), and Pit (810,90). Other source
destinations are omitted from the generated exits until their interactions and
content are supported.
