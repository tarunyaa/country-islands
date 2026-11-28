# World interaction and approach foundation

`engine/interactions.ts` is pure application logic. It does not change player
coordinates, quest state, inventory, dialogue or room loading. The caller acts
on a reached target and retains ownership of manual input and notices.

The source precedent is `gameplay.swf`'s `setExitClick` (recovered frame 1,
line 2774): mouse release calls `char.clickClipTarget`, and the target's callback
loads the destination only when approached. In the pinned `char.swf` source,
`clickClipTarget` starts at line 719 and `targetControl` at 733. Its approach
logic uses padding 20, waits for resting stand/climb states, and uses vertical
and horizontal target flags. The new helper follows that interaction sequence;
it is an adapter to the existing ordinary mouse controller, not a complete
translation of AS2 targetControl, NPC following, or a general pathfinder.

## Integration

1. On pointer **release**, convert the canvas point into world coordinates and
   call `hitInteraction(room, point)`. Sprite bounds subtract `originX/originY`
   from their registration points. Priority is pickup, NPC, exit, then later
   elements within a category; broad exit bounds cannot swallow foreground art.
2. Call `createApproach(target)`. It copies authored targets rather than retaining
   mutable content references. The authored exit point remains available, while
   its steering point is clamped to the room. The content's exit bounds serve
   as its activation volume.
3. Once per source tick, call `stepApproach(state, player)` before movement.
   Replace the current state with its returned `state`, and use the returned
   `input` when status is `approaching`. Continue the established movement →
   camera → child timeline order. Recheck on the next tick, after the previous
   tick's movement has settled.
4. On `reached`, resolve the target ID against the current room and perform its
   dialogue, collection or transition. Reaching needs strict distance less than
   40 on both axes and zero velocity, with a grounded or climbing player in an
   idle/climb state. A jump apex, landing recovery, anticipation or rolling
   state cannot trigger it. Exits may instead
   reach at rest inside their activation volume. This supports a Pit go-up
   marker whose authored point is above the reachable rope top.
5. On manual pointerdown, `cancelApproach(state)` and give control back to the
   real pointer. On `blocked`, stop approach input and show the explicit route
   limitation. Room changes should discard the previous approach.

The approach driver defaults to 620 source ticks (20 seconds) total, and 93
ticks (3 seconds) without a quarter-unit improvement toward its steering point.
Both limits are configurable positive tick counts. Completed, blocked and
cancelled states always return a released neutral pointer. The helper does not
restart an approach automatically.

## Ordinary boundary traversal

After movement, call `findBoundaryExit(room, previousFeet, nextFeet)` before a
generic unported-boundary notice. It returns an authored exit only when the
feet segment crosses outward through a room edge and that intersection lies
inside an exit activation volume touching the same edge. This allows the
City2 hole to enter the Pit before landing on baseGround below the visible
room height, even when one falling step passes the entire activation volume.
Left/right clamping that arrives exactly on the room boundary also counts.
Boundary selection expands exit volumes by two world units on each side. The
City2 street feet are at y1255.6 while its east exit ends at y1254.6; this small
native-foundation allowance lets ordinary east traversal reach the village.
It affects only this boundary helper, not click hit selection or player/room
collisions. Feet more than two units outside a source volume are still rejected.

Stationary boundary positions, inward room arrivals, unrelated edge crossings
and interior doors do not trigger this helper. At diagonal crossings the first
valid edge intersection wins, with content order breaking ties. The application
still owns loading the returned exit's destination and discarding old-room
input/approach state; the helper never changes coordinates itself.

## Boundaries

Steering uses world units and deliberately crosses the ordinary controller's
60-unit initial mouse dead zone. It releases within the arrival volume so the
existing drag can bring the player to rest. Higher nearby targets request a
jump or rope ascent; lower targets request descent only while climbing. It does
not enable City2's absent `canDrop` flag, choose a route around walls or search
for intermediate platforms. An unreachable target reports blocked instead of
teleporting the player or holding synthetic input forever.

Forty-unit arrival volumes, hit priority, boundary clamping/tolerance and timeout notices
are explicit native-foundation choices. Original NPC tracking also includes
facing-dependent spacing and target-control-specific acceleration. Those are
not claimed as preserved by this ordinary-controller adapter.
