# Early Poptropica: City2 native extraction

This experiment uses the **AS2** preserved build, not the newer AS3 artwork. All room artwork and cursor graphics are exported offline. The browser loads SVG images and generated TypeScript data; it executes no SWF or ActionScript.

## Reproduce

Use JPEXS FFDec **26.5.0**, a Java runtime, and the preserved library beside this project:

```sh
python3 tools/room-extract.py --java /path/to/java --ffdec /path/to/ffdec.jar
```

The tool checks the hashes of both source SWFs before exporting. `public/assets/city2/provenance.json` records the original file hashes, symbol IDs, and output hashes. Java/FFDec are development tools only; neither ships with the game.

## Room geometry

The original scene symbol 185 defines `rightLimit=3150`, `downLimit=1320`, `leftLimit=upLimit=0`, `baseGround=1482`, `gravity=1.5`, and room name **Main Street**. The source is authored at **31 frames per second**.

The visible street contact line is **y=1255.6**, recovered from ground hit symbol 171. `baseGround=1482` is the fallback below the street, not the visible sidewalk height. The original configured arrival coordinates are **897,560**; the char placement in the SWF is **897,560.9**. The native build now starts and restarts at the configured aerial coordinates with an airborne falling pose, and uses the source base ground. The earlier street-level reset and flat street fallback have been removed. This reproduces the entry position, not the complete original shell/blimp arrival sequence.

The generated `city2.platforms` contains **34 collision surfaces**, each with a transformed filled polygon, display bounds and surface endpoints. Symbols 19/171 contain explicit local surface lines from (-50,0) to (50,0); symbol 175 supplies small roof seam connectors. The full placement matrix is applied and SWF twips are divided by 20. These cover the curved museum roof as piecewise slopes, diner roof, water tower levels/roof, blimp basket platform and arcade roof. The controller uses the polygons for feet contact, endpoints for support height and slope speed projection, and the previous tick's support to preserve the recovered movement/hit-test order.

The export also includes **four wall regions** from sprite 173/shape 172 and **one rope region** from sprite 180/shape 179. Each retains its original registration point, transformed polygon and bounds. The controller implements narrow-body wall contact/pushing and source-guided rope capture, ascent, descent, top guard, holding and sideways release; the character uses the recovered climb/push poses. These translations have focused regression coverage, but full Flash event ordering and source/native collision parity remain unverified.

The original City2-only slice left room exits, target-approach interactions and
travel unported, and displayed a demo-boundary notice near the manhole and room
edges. That describes the initial extraction, rather than the current connected
game. The active world now includes Museum, Jamestown and Pit, approach-based
interactions and shared map/blimp travel. See [architecture](architecture.md)
for current scope. Original click zones, destination/spawn data and blimp
approach behavior are mapped in the [source inventory](../../legacy/docs/reference/early-source-map.md).

## Native image layers

Each room SVG is normalized to a **0 0 3150 1320** viewBox, matching the source bitmap clipping region. The artificial bounding-box translation introduced by FFDec is removed, so source and native world positions coincide.

| Image | Original symbol | Conversion |
| --- | --- | --- |
| `backdrop.svg` | bdVector 78, first frame | Original sky/distant scenery, 0.88 scale baked into SVG, source fill #139ffe |
| `background.svg` | bgVector 158, first frame | Original buildings, pavement, signs, and scenery, transparent image |
| `foreground.svg` | shape 182 and blimp 184 | Original neon shop lettering, rope, pavement details and blimp; blimp placed at source (795.2,756.05) |

These contain no player or NPC baked into the images. They are static snapshots of the respective graphic timelines; animated fish, water drips, torch effects, quest items, and NPCs are omitted. The foreground is drawn after the avatar, matching the source depth ordering. Building doors are artwork until their interactions are ported.

The standard game viewport is **640×480**, as defined by `PopAppStates.RETURN_USER_STANDARD`; its placement in the larger Flash shell is (186,102). The shell itself is not the game viewport. `gameplay.swf` defines camera easing by rounded delta/4, vector cap `panMax=70`, and vertical target `char.y-90`. The distant backdrop moves at an effective **0.8 camera factor**, because original `bd.x=-camera.x/5` and `bd.y=-camera.y/5` occur within the translated camera. Its source drawing scale is 0.88.

## Original directional pointer

The exported cursor is `framework.swf` symbol **55** from the `LibPointer` hierarchy. Its four frames are `side`, `up`, `down`, and `none`. The generated data includes both whole-frame assets and separate head/tail assets. The separate tail preserves the original distance-dependent stretch without stretching the arrowhead.

The source pointer instance uses **0.8 scale** and **0.5 alpha**. Whole-frame bounds are 33.8×30.55, with hotspot (2.9,15.25). Cursor head assets have their own bounds/hotspot; the tail is placed at local x=17.15 and has hotspot (1,8.5). For side/up, draw the tail with horizontal scale `min(7,distance/100)`, where `distance=sqrt(dx²+(dy+65)²)`.

`PointerView.updateDirectionalBasedOnDistanceFromChar` defines:

- `none` inside -60<dx<60 and -120<dy<-10.
- `up` for dy<-120.
- `down` for dy>-10.
- `side` otherwise, with rotation 180° for dx>=0 and 0° for dx<0.
- Other states rotate by atan((dy+50)/dx), converted to degrees, plus 180° when dx>=0.

The source coordinates refer to the character registration point, so the runtime must keep pointer/character coordinates in the same viewport space. `none` also has partially transparent outlines within its SVG in addition to the parent's alpha. The up state supplies its own green tail (`city2.cursors.up.tail`, symbol 52), while the default side tail is symbol 49. Both are sprites containing static vector shapes; the ratio flag on the up-tail placement does not make it a morph shape.

## What this proves

The original AS2 room's static vector art, collision surface placements, and cursor visuals can be converted into ordinary web assets reproducibly. It does not establish pixel parity, complete collision parity, working room exits, quests, NPC behavior, or full-island completion. Those require runtime comparisons and additional translated systems.
