# Early Poptropica source map

Prepared November 26, 2026. **Source-derived; not a completed gameplay record.**
This inventory maps the selected preserved AS2 build. It does not prove that
the preserved quest completes, that saves work at runtime, or that the native
port behaves identically. Those remain coordinator playthrough/comparison work.

The machine-readable companion is [early-source-map.json](early-source-map.json).
It contains 15 scene files, 31 exit placements (including 6 dynamic ad exits),
496 direct scene collision instances, 6 actual quest pickup placements, source
dialogue/state calls, item-card text/scripts, and relevant shared functions.
Full SWF hashes appear in `sources`; each evidence pointer names that SWF,
the exported script path, script SHA-256, and source line. Symbol/depth IDs and
placement matrices tie geometry back to the SWF display list.

## Reproduce and verify

Use Java and **JPEXS FFDec 26.5.0**. The original library is read-only input.
The tool exports into a temporary directory and writes only this reference
inventory. It modifies no SWF, native runtime, profile, or deployment.

```sh
python3 tools/reference-early-map.py \
  --java /path/to/java \
  --ffdec /path/to/ffdec.jar

# Independently re-export and compare the saved JSON byte for byte:
python3 tools/reference-early-map.py \
  --java /path/to/java \
  --ffdec /path/to/ffdec.jar \
  --check
```

Run from `legacy/`, or use an absolute tool path. The JSON has no
temporary absolute paths. `tool` records the converter, generator path and JAR hash;
`sources` pins 25 input files. The archive SHA-256 is
`9d17bce55743ccef694f6ebb92ade30bfae17073ef1b6c12463e5e66186cc1cd`.
The configuration is `framework/data/config.xml`, SHA-256
`834a3a644f3809e4e941b19de968a3894842884c8a05e02920c3cfd2899141ec`.
It selects island `Early`, main scene `City2`, medallion `1001`, and initial
coordinates `897,560`.

The tool checks that every static graph destination exists, only actually
placed item symbols count as pickups, City2 has its rope/four walls/two travel
targets, and the village source contains the three return events and medallion
award. These checks detect mapping mistakes; they are not game tests.

## Scene identity and quest graph

Names below come from each scene's `roomName`; dimensions are authored
`rightLimit` and `downLimit`, not necessarily the bounds of all artwork or
collision. `baseGround` is the source fallback, not the visible sidewalk.

| Scene ID | Source display name | Scene symbol | Limits | baseGround |
| --- | --- | ---: | ---: | ---: |
| City2 | Main Street | 185 | 3150 × 1320 | 1482 |
| Jamestown | Early Poptropica | 124 | 4000 × 850 | 1100 |
| Balance | Storage Cavern | 168 | 1964 × 1600 | 1800 |
| Pit | The Pit | 71 | 1037 × 1719 | 1719 |
| Dark | Dark Room | 91 | 2400 × 2200 | 2156 |
| City | Poptropica Towers | 167 | 3700 × 1370 | 1572 |
| Giant | The Purple Giant | 144 | 2064 × 700 | 1000 |
| Garden | Giant's Garden | 154 | 2600 × 950 | 1200 |
| Graveyard | Aircraft Graveyard | 193 | 2600 × 950 | 1200 |
| Museum | The Museum | 93 | 1200 × 800 | 767 |
| Common | PopShop | 69 | 700 × 700 | 680 |
| Arcade | Arcade | 313 | 796 × 782 | 760 |

Verify exact optional-room fallback values from JSON before implementing them.
The three other files are `AdGroundH`, `AdSkyH`, and `AdUnderH`. Their exits
resolve from stored `leftExit`/`rightExit` arrays set by the previous scene;
they do not have one globally fixed destination. `roomGraph` resolves the
onward destination for each entering route and records the intermediary.
The preservation wrapper can replace these scenes with `flashpoint/adSkip.swf`
when ads are disabled (`src/runtime/index.js`); this source map does not claim
that the original ad corridors render during the preserved reference session.

The required route forms these connections:

```mermaid
flowchart LR
  City[City / Towers] <--> City2[City2 / Main Street]
  City2 <--> Jamestown[Jamestown / Village]
  Jamestown <--> Balance[Balance / Well cavern]
  City2 <--> Pit
  Pit <--> Dark
  Dark <--> City
  City <--> Giant
  Giant <--> Garden
  Garden <--> Graveyard
  Garden --> City2
```

Ground/sky/underground lateral routes pass through the appropriate ad scene
in the source build. This is a logical route diagram, not a spatial map or
proof of two-way geometric reachability. Museum returns to City2; Common and
Arcade are explicitly marked multiplayer entry targets in City2. Those social
spaces are outside the native foundation scope.

## City2 metadata for M1

Source: `scenes/islandEarly/sceneCity2.swf`, SHA-256
`abed7786d57dbff6f8d0ebecbc87bcf412b05475974f5a925f4b367e1f679b02`.
Main scene symbol 185 uses gravity 1.5 at 31 frames per second.

There are **34 ground/platform placements**, **4 wall placements**, one
climb placement, and the Signal Flag pickup. The existing native line export
covered the 34 surfaces; it did not previously implement walls or climbing.

The rope trigger is sprite 180 at depth 1246. It nests shape 179, whose local
rectangle is x −49.95 to 50.05, y −50 to 50. Its placement matrix has
`tx=794.8, ty=937.15, a=.19004822, d=4.182251, b=c=0`.
The resulting display AABB is approximately x 785.307 to 804.312 and
y 728.037 to 1146.263. Its source handler is `climbHit`, without `base=true`.
This is the blimp rope.

Wall sprite 173 nests shape 172 with the same local rectangle. The placements
have no rotation:

| Depth | Clip registration x,y | Scale x,y |
| ---: | --- | --- |
| 1161 | 670.45, 1374.15 | 1, 2.1104736 |
| 1163 | 802.5, 1374.15 | 1, 2.1104736 |
| 1237 | −166.15, 568.25 | 1.2499847, 15.558365 |
| 1239 | 3514.6, 568.25 | 1.2499847, 15.558365 |

`wallHit` tests the player hit clip against the wall, pushes the player to the
appropriate wall edge using the two clip widths, and clears horizontal speed
and acceleration. A generic world-edge inset is not that behavior.

City2 ExitClick sprite 17 nests shape 16 with local x −50 to 50, y −100 to 0.
Key source click zones and destinations are:

| Depth | Label | World display AABB x,y,width,height | Destination/spawn |
| ---: | --- | --- | --- |
| 1171 | GO DOWN | 687.5, 1172.54946, 100, 308.05054 | Pit at 810,90 |
| 1169 | GO RIGHT | 2996.95555, 1128.60055, 429.8889, 125.99945 | AdGroundH 46,815; onward Jamestown 30,800 |
| 1173 | GO LEFT | −287.708425, 1114.60061, 436.01685, 139.99939 | AdGroundH 954,815; onward City 3670,1330 |
| 1167 | ENTER | 362.45073, 1106.66506, 135.99854, 148.93494 | Museum at 615,740 |

The manhole zone extends down to y1480.6 and targets that registration point.
`baseGround=1482` has a source role below the sidewalk; replacing it with a
flat street everywhere would conceal the manhole opening. Until the native Pit
transition exists, the build needs explicit handling of that unported exit so
falling into it does not strand the player.

`setExitClick` uses **release → clickClipTarget → targetFunction → exitRoom**.
It does not establish an automatic transition on crossing a rectangle.
The source waits for the player to reach a target; transition code saves the
source/target positions and direction, and carries ad routes in local data.

Blimp travel is a separate custom interaction: City2 sprite 178 is placed at
depths 1241 and 1248. Release starts a click-target approach; the handler waits
until both coordinate differences are below 40 and both movement speeds are
zero, then opens `travelmap.swf`. Do not treat the artwork or rope alone as
working travel. Full placement metadata and script are in `travelInteractions`.

## Pickups, NPCs and persistent state

Item names here are verified by the extracted item-card text, rather than
inferred from filenames. Only **placed** symbols are counted. Several scenes
embed definitions for all six items but place just one; an embedded library
symbol alone is not a pickup.

| Item ID | Card title | Placed scene | Symbol / depth | Clip registration x,y |
| ---: | --- | --- | --- | --- |
| 1 | Water Bucket | Garden | 19 / 490 | 2385,903 |
| 2 | Golden Egg | Dark | 13 / 802 | 1144,1210 |
| 3 | Signal Flag | City2 | 13 / 1295 | 1868,245 |
| 4 | Glow Stick | Balance | 32 / 1549 | 210,203 |
| 5 | Jet Pack | Graveyard | 34 / 671 | 2275,845 |
| 6 | Prized Porker | Pit | 17 / 1254 | 918,1685 |
| 1001 | Island Medallion | Awarded in Jamestown | not a world pickup | settler6 interaction |

Use JSON for exact IDs/depths before conversion. The six pickup depths are
display-list identities, not new game item identifiers.

The village uses authored classic settler NPCs, rather than treating every NPC
as the modern player rig. The scene instance names are meaningful:

| Instance | Role | Item consumed | Event recorded |
| --- | --- | ---: | --- |
| settler3 | Pig owner | 6 | returnPig |
| settler4 | Bucket owner | 1 | returnBucket |
| settler5 | Flag owner | 3 | returnFlag |
| settler6 | Ship settler; medallion award | none | item1001 awarded once |

Jamestown `init` reconstructs the visible returned objects from completed
events. `checkShip` enables the ship, settler6 and three ship collision clips
only when settler3, settler4 and settler5 are completed. Returning the flag
before the other two is supported: the alternate dialogue waits for the rest
of the possessions. Do not impose guide order as a stricter engine rule.

Giant `init` checks item2 and event `returnEgg`. Completing the egg handover
records `returnEgg`, consumes item2, raises the club and removes the barrier on
revisit. The exact animation/collision sequence still needs gameplay comparison.

Three distinct persistence concepts are present in the shared avatar source:

- `inventory[Early]`: items currently owned.
- `removedItems[Early]`: consumed/returned item IDs. `deleteItem` removes an item
  from inventory and appends it here. `hideObtainedItems` merges inventory and
  removed items when hiding world pickups, preventing respawns after handover.
- `completedEvents[Early]`: named world/quest changes, including the four return
  events above. `completeEvent` checks for an existing event before adding it.

Per-room saved x/y positions, facing direction, and equipped appearance parts
are additional state. The future native save schema can use different names,
but must preserve these semantics. Inventory and completed flags alone do not
fully describe consumed-item ownership.

`getItem`, `deleteItem`, `completeEvent`, and room exit code flush local shared
objects and have registered-account server branches. Source callbacks are
mapped in `sourceFunctions`; their presence does not prove successful storage,
network responses, or recovery in the preserved browser build.

## Special mechanics needing translation and comparison

- **Climbing:** main `char.swf` `climbHit` tests the feet point against the filled
  trigger. Jump/roll/up/down can engage it. It pulls toward the rope axis;
  upward motion is `climbSpeed`, downward motion is 1.5 times that. Ascent stops
  at the trigger's upper extent unless `base=true`; leaving clears the latch.
  Balance contains seven climb placements, including three base triggers.
- **Well platforms:** Balance sprite142 tilts toward the average horizontal
  offset of supported players/objects (up to 30 degrees at an edge), eases by
  one quarter of the error, and limits each tick's angular change to 1 degree.
  Sprites150/156 provide moving platforms; source references retain their
  placement callbacks and relationships. Its water uses `riverHit`.
- **Spiders:** Pit has six `enemyHit` placements. Hanging spider symbol34 uses
  hitSpin −12, hitVSpeed 0, hitSpeed15; walking symbol53 uses −4, −20,15.
  Their target selection and movement are stochastic; parity checks should
  control or record randomness rather than expect arbitrary runs to coincide.
- **Darkness:** Dark `init` checks item4. With it, the black layer is disabled,
  a blocking ground is removed and held-item frame2 is selected. Without it,
  the avatar is blackened, light/foreground layers are hidden and three ropes
  are disabled. A cosmetic dark overlay alone misses functional changes.
- **Giant/sky traversal:** preserve the club exchange, cloud behavior and
  source collision callbacks, including their state reconstruction on revisit.
- **Propellers:** Graveyard has four `windColumnHit` instances and nine angled
  wall instances; their force behavior comes from the shared character rules.
- **Jet pack:** the active item5 card's symbol20 toggles `packFrame` between
  `"jet"` and 1, calls `setParts` and persists appearance. It hides equip controls
  outside `Early`. Embedded legacy scripts in a card are not automatically
  evidence that their behavior executes; follow the active card display list.

## Remaining M0 work

The coordinator still needs to perform the recorded fresh-player route, compare
actual visible rooms/IDs with this map, exercise item use and return callbacks,
and verify intermediate/completed saves and revisit behavior. Required-resource
failures and any Ruffle-versus-historical-Flash differences must be recorded.
This source inventory does not advance those gameplay gates to complete.
