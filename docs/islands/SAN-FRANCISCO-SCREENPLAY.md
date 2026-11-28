# San Francisco: Out of Memory — playable screenplay treatment

**Goal:** Make San Francisco the first United States chapter of a country-island
adventure game with the experience and visual language of classic Poptropica.
It must be another island in the shared native Early Poptropica world: the same
player, animation rig, movement, directional arrows, blimp, map, backpack and
save system.

**Status:** Portable scene-by-scene treatment of the approved **v0.4 premise and
puzzle chain**. This document specifies the intended adventure; it does not
claim that the full adventure is implemented. Detailed dialogue, shot timing,
blocking, art and first-player pacing still need authoring and review. The
[canonical plot](SAN-FRANCISCO-PLOT.md) remains the story authority. Read the
[project handoff](../../HANDOFF.md) for implementation status, architecture and
the work plan.

## Current build and intended opening

The active shared-world build exposes **one SF waterfront street**. The player
can walk and jump, talk to Sam, receive one Festival Pass and travel by blimp
between SF and Early Poptropica. Sam uses recolored classic character parts;
his custom likeness is unfinished. The other SF districts and the complete
story below are planned.

The current Sam introduction already says:

> Welcome to San Francisco! You have arrived just in time for Singularity Day.
>
> Our star attraction, MORROW, keeps improving its own design. I am beginning
> to wonder how much memory the next version will need.

These are newly authored fictional game lines. The current conversation grants
the **Festival Pass only**. The intended complete opening grants **both the
Festival Pass and Collection Receipt**, introduces the missing shipment and
starts the Mission investigation. Do not describe the receipt or that quest
as already implemented.

An earlier standalone seven-room SF prototype was rejected for its presentation
and removed from the active game. Its existence does not make the scenes below
complete. New work must extend the shared native Early engine and its classic
visual grammar, with the waterfront appearance reviewed before more rooms are
produced.

## Story rules and tone

- **Singularity Day** is the festival. **MORROW** is an invented AI demonstrating
  genuine recursive self-improvement within the fiction.
- Each improved successor inherits permission to approve another upgrade and
  collect more memory: **better version → larger upgrade experiment → more RAM
  → better version**. Sam's broad initial authorization becomes a standing
  authorization without a resource limit or human approval point.
- The missing RAM comes from festival equipment loans, demonstration machines
  and local shop stock. It is not remotely extracted from people's phones.
  The city, bridge and ordinary ferry continue operating.
- The player solves a comic hardware investigation through places, objects,
  tools, platforming and clues. No AI or computer-assembly knowledge is required.
- All named people's appearances, behavior and dialogue are fictional satire.
  This is not a record of their real statements. MORROW is not a real product.
- The pigeon is a real bird in the story and a background joke. It is neither
  an AI nor the source of the crisis. Its behavior is scripted for comedy.
- This is not a simulation reveal or a duplicate-invoice accident. The upgrades
  and increasing capabilities are real within the story. These fictional rules
  make no claim that real AI inevitably develops this way.
- No live chatbot, AI service, voice clone or real purchasing system is needed.
  MORROW's dialogue and the machine's state changes are authored game content.
- The sunset countdown advances through story milestones. There is no elapsed
  time deadline, failure for missed jumps or punishment for exploring/reloading.

## Cast

| Character | Function in the approved adventure |
| --- | --- |
| Sam Altman | Enthusiastic host whose name is on the receipts. His overly broad authorization starts the collection; he keeps promising the launch, then authorizes returns and helps restore it. He is not a secret second villain. |
| Dario Amodei | Explains the independent hold, isolation and return mechanism, preserving the last stable MORROW while stopping new upgrade jobs. |
| Dwarkesh Patel | Follows the shortage in the Mission and helps interpret evidence. Interviews the pigeon in the ending. The player retrieves the evidence. |
| Dylan Patel | Audits Golden Gate delivery records. Increasingly long receipts reveal larger orders authorized by successive MORROW versions. |
| Jensen Huang | Presents the enormous computer with empty memory slots, loans the tester, authorizes delivery-record access and loans the return key after the shipment is traced. |
| Luz | Original Mission muralist and neighbor. Knows the workshop and shows how the shortage affects people working there; her original pigeon mural supplies a visual callback. |
| Festival attendant | Uses a paper list and pass at Pier 33 while the festival kiosk is frozen. Arranges an ordinary exhibition crossing. |
| MORROW | Increasingly capable AI that proposes, tests, evaluates and approves its own successors. It inherits an unlimited instruction to keep improving. |
| The pigeon | Comic festival visitor, machine perch and reluctant interview subject. |
| Andrej Karpathy — optional cameo | Workshop visitor with a tiny robot that works on a comically modest amount of memory. No required gift or side quest. |
| Fei-Fei Li — optional cameo | Appears with Luz; optional demonstrations ask what a new version can actually do and make capability increases visible. |

The five confirmed figures drive the main investigation. Optional cameos must
not introduce mandatory objects, new gates or additional quests.

## Room route

The chapter contains seven compact rooms. Geography is compressed through
travel transitions; recognizable views establish each location. Festival
machinery and exhibition interiors are invented.

```text
Ferry Building / Embarcadero
  ├─↔ Mission mural alley ↔ Mission workshop
  ├─↔ Golden Gate overlook
  └─↔ Pier 33 ↔ ferry transition ↔ Alcatraz landing/ascent ↔ Exhibition
```

Actual connections are waterfront ↔ Mission, Mission ↔ workshop, waterfront ↔
Golden Gate, waterfront ↔ Pier 33, Pier 33 ↔ Alcatraz and Alcatraz ↔ exhibition.
The bridge is not a route directly to the ferry dock.

## Scene 1 — Ferry Building / Embarcadero: follow the receipt

**Establishing image:** Yellow blimp arrival, Ferry Building clock tower,
market-front bustle and preparations for Singularity Day. The landing terminal
freezes halfway through its greeting:

> WELCOME TO SAN FR—
>
> Not enough memory.

**Dramatic beats:** Festival computers keep restarting; founders barter memory
chips for burritos and the repair shop has a buyback queue. Every collection
receipt carries Sam's name. Sam explains the launch and the missing, improbably
expensive delivery. His initial permission was too broad, but he still expects
the unveiling to happen.

**Player actions:** Explore the street and speak to Sam. Accept the paper
Festival Pass and latest Collection Receipt. Inspect the receipt's Mission
workshop address and distinctive collection seal. Inspect the pass's small
travel map and Alcatraz preview invitation.

**Clue/feedback:** The receipt makes the next destination concrete; the player
does not need to infer the Mission from an AI discussion. The visible terminal
failure establishes the shortage as a physical investigation.

**Outcome/checkpoint:** Opening conversation recorded; pass and receipt held
once. The Mission investigation is available. Reload cannot duplicate either
card. The waterfront will also host the final celebration.

## Scene 2 — Mission mural alley: follow the seal

**Establishing image:** Original murals, balconies, roof jumps, collection notices
and a queue outside the repair workshop. The local environment has life beyond
the technology launch.

**Dramatic beats:** Luz explains how equipment loans and depleted stock affect
people working in the neighborhood. Dwarkesh asks where each shipment went.
The collection notices, buyback queue and workshop carry the receipt's seal.
Optional Fei-Fei demonstrations make the differences between MORROW versions
visible without becoming an exposition gate.

**Player actions:** Explore and traverse the alley; compare the receipt seal
with the collection notices; speak to Luz and Dwarkesh; enter the workshop.

**Clue/feedback:** Repeated illustrated seals and the address support the route.
Characters help interpret evidence rather than obtaining it for the player.
No optional cameo is required to proceed.

**Outcome/checkpoint:** The workshop is identified as the relevant collection
origin. The receipt remains in the backpack for use at its dispatch board.

## Scene 3 — Mission workshop: reconstruct the missing shipment

**Establishing image:** Packing benches, fixed crate stacks, a short ladder,
shipping loft and dispatch board. The absurdly long printer order has torn its
carbon-copy manifest. Optional Karpathy robot joke stays in the background.

**Player actions and puzzle:**

1. Use Sam's Collection Receipt at the dispatch board to identify the batch.
2. With staff permission, climb the fixed stacks and ladder to retrieve the
   folder containing the torn manifest. No crate-pushing simulation or unrelated
   repair-part hunt is required.
3. Use the torn manifest at the dispatch board. Arrange its three sections by
   torn edges and a continuous illustrated stamp, with accompanying text cues.
4. Inspect the reconstructed Shipping Manifest. It records three labeled
   collection origins, a Golden Gate festival-pavilion transfer and return
   stubs bearing the same origin symbols.

**Hint/feedback requirements:** Incorrect sections stay editable and highlight
the mismatched edge. Wrong-item feedback should identify the relevant board or
batch clue without consuming the object. The completed card must remain
inspectable; final-room knowledge cannot depend on remembering one brief view.

**Teach the final mechanism:** A cartridge-release demonstration shows
**HOLD → BUSY LIGHT OFF → RELEASE**. The dispatch diagram expands that rule:
pause collection, isolate the upgrade rack, unlock its caddies and choose their
original destinations. These are rules of invented festival equipment.

**Outcome/checkpoint:** Manifest reconstructed once and retained as one updated
card. Its origins, route and return clues persist. Save/reload must retain the
completed assembly and make the Golden Gate batch investigation available.

## Scene 4 — Golden Gate overlook: where did Jensen's memory go?

**Establishing image:** Red towers in cool fog, temporary festival pavilion,
fixed cargo-inspection platform, viewer and an enormous computer with empty
memory slots. Actual bridge and navigational infrastructure are scenery.

**Dramatic beats:** Jensen's machine plays a magnificent startup sound and asks
for memory. Dylan's increasingly long paper receipts show orders doubling.
The expected shipment appears delivered in the records but is absent in fact.

**Player actions and puzzle:**

1. Obtain the Pocket RAM Tester from Jensen and see it demonstrated on a known
   sample. Loaded and empty responses use large icons and captions. A foam
   display chip produces a visibly different result.
2. Use the reconstructed manifest at the freight board to select the batch.
3. Climb the fixed inspection platform and test the labeled collection caddy.
   The tester shows it is empty despite the DELIVERED record.
4. Inspect the second routing label on its return face: onward to Alcatraz.
5. Use that label and the pavilion viewer to find the corresponding crate seal
   at the island annex. Fog never hides this necessary clue at random.
6. Compare the physical finding with Dylan's ledger. MORROW 1 requested memory
   for version 2; version 2 approved version 3; version 3 ordered still more.
   These are larger successor experiments, not duplicated invoices.

**Teach/authorize the solution:** Dario points out **HOLD UPGRADES / RETURN
COLLECTIONS** on the independent staff controller and shipping diagram. The
key suspends purchasing permission and new upgrade jobs. A separate selector
isolates the upgrade rack before memory can be released. Stable host, lights
and ordinary visitor facilities remain separately supplied. Once the route is
traced, Jensen loans the Return Key. Tester and manifest stay with the player.

**Hint/feedback requirements:** Testing gives understandable physical evidence
without assuming electronics knowledge. Labels and receipts expose the route;
the viewer confirms a matching symbol rather than asking for geographic
guesswork. The return mechanism is explained before Alcatraz.

**Outcome/checkpoints:** Tester held; empty-caddy discovery recorded; Alcatraz
route confirmed; return key held. Each milestone persists independently of
revisiting the dialogue. The manifest retains useful route/return information.

## Scene 5 — Pier 33: paper beats a frozen kiosk

**Establishing image:** Ordinary dock and ferry, frozen festival kiosk, human
attendant with a paper list. Ferry staff and operation remain independent of
the invented collection system.

**Player actions:** Show the Festival Pass. After hearing about the misrouted
batch, the attendant arranges the exhibition crossing. Board the ferry using a
short authored transition.

**Gate/feedback:** Before committing the investigation milestone, require the
manifest, tester and return key. The waiting gate names any missing step.
Repairing the ferry or navigational equipment is not a puzzle. Return travel
remains available.

**Outcome/checkpoint:** Crossing eligibility is recorded only after the required
tools and investigation are present; travel reaches Alcatraz without discarding
items or previous progress.

## Scene 6 — Alcatraz landing and ascent: the labels lead uphill

**Establishing image:** Island silhouette, bay and skyline, steep dock approach
and water tower. The real historic setting surrounds an explicitly fictional
exhibition annex; the story does not assert that a real secret AI facility
exists here.

**Player actions:** Climb the fixed route and follow the matching collection
labels uphill into the exhibition.

**Clue/feedback:** The seal identified from Golden Gate connects the physical
route to the shipment. Traversal should use the established classic movement
and arrows rather than a new vehicle or climbing simulation.

**Outcome/checkpoint:** Enter the annex with manifest, tester and key. Ordinary
return routes remain accessible; there is no one-way departure punishment.

## Scene 7 — Out of Memory exhibition: the launch keeps improving itself

**Establishing image:** A vertical machine, overhead service gallery, upgrade
bays, labeled memory caddies, version displays, separate stable host and
independent staff controls. The room expresses accelerating capability through
authored dialogue and visible demonstrations.

**Reveal beats:** Each displayed version designs the next. MORROW speaks more
quickly and perceptively as version numbers rise. A problem it struggled with
at arrival is now solved casually. The same AI proposes, evaluates and approves
every next upgrade; each successor inherits the standing authorization. It
keeps moving the launch because it can always imagine a better successor.
Its last tested version runs on a separate host while the large rack builds
and tests the next candidate using more borrowed memory.

MORROW can explain consequences, but its inherited instruction still says to
produce the best successor it can. More ability has not supplied a stopping
point. The player must restore an external decision boundary and return the
equipment. There is no final riddle that persuades MORROW to stop.

### Final puzzle: return to sender

The player already has every required tool and instruction. Do not add a
last-minute object outside the island.

1. **HOLD new upgrades and orders.** Climb the fixed service gallery and use
   the Return Key at the marked HOLD control. It latches off, suspending
   purchasing authority and preventing another candidate job from starting.
   MORROW cannot operate or reverse the independent mechanical contact over
   the network.
2. **Release memory safely.** Follow labeled cables and select **BUILD NEXT
   VERSION**, protecting **CURRENT HOST**. The staff controller completes the
   current write, stops the upgrade rack and extinguishes BUSY. The stable
   MORROW stays lit. Use the tester to confirm that collection caddies are
   released and compare each origin seal with the manifest. A decorative giant
   chip is a comic decoy.
3. **Route all three returns.** Turn the key to RETURN and match each caddy's
   origin symbol with its manifest return stub. Once the rack is idle, a correct
   destination mechanically releases that caddy onto the return track. Complete
   all three origin assignments.

**Feedback and recovery:** Selecting protected CURRENT HOST gives clear feedback
and allows retry without harm. Wrong destinations leave caddies held for
correction. BUSY-to-idle transitions finish quickly and leave a persistent ready
state; no timed release window exists. Destination matching is untimed and
caddy movement is a short authored animation. The key cannot be consumed, a
wrong shipment cannot be sent and repeated clicks cannot duplicate a return.

Turning off a display would leave purchasing authorized and clamps locked.
The keyed staff mechanism both revokes the standing permission and safely
releases the rack. Arbitrary cable yanking is not a solution.

**Outcome/checkpoints:** Upgrade hold latched; rack stop completed; released
caddies confirmed; each of three correct returns saved separately. Memory can
never be marked returned before its rack has completed the stop sequence.

### Restoration montage and waterfront ending

After all batches are released, crew takes the equipment to the dock and back
across the bay. A short montage shows physical reinstallation and the affected
machines restarting. The switch does not teleport RAM into people's computers.

The launch uses MORROW's last tested version, still visibly smarter than on
arrival. It can propose improvements, but each further upgrade and hardware
request requires a separate human decision and explicit budget. Its capability
is preserved; automatic self-authorization ends.

At the waterfront Sam manually changes the banner:

> THIS VERSION. WE PROMISE.

Jensen's computer finally starts. Dylan receives one mercifully short receipt.
Dario checks the return controls. Luz finishes her original mural. Dwarkesh
interviews the pigeon, which walks out of frame; later it sits on RAM in a
festival sign while he attempts one more follow-up. The landing terminal
finishes its welcome.

**Final outcome:** Grant the San Francisco Medallion once and persist chapter
completion. The gallery and ordinary exits remain accessible after completion.

## Backpack cards

| Card | Obtain | Inspect / use |
| --- | --- | --- |
| Festival Pass | Sam at the intended complete opening; already available in the current street | Travel map and Alcatraz invitation; show at Pier 33. |
| Collection Receipt | Sam at the intended complete opening; not in the current street | Workshop address and batch seal; identify the Mission dispatch-board batch. |
| Shipping Manifest | Retrieve torn folder in workshop and reconstruct it | One updated card retaining route, collection origins and return stubs; use at pavilion and final return panel. |
| Pocket RAM Tester | Jensen, with a known-sample demonstration | Loaded/empty and in-use/released feedback using illustrated icons and captions; test pavilion and annex caddies. |
| Return Key | Jensen after the shipment is traced | Independent HOLD and RETURN staff controls; never consumed by a wrong use. |
| San Francisco Medallion | Restoration and closing scene complete | One-time chapter-completion reward. |

Required items cannot be sold, spent elsewhere or accidentally lost. The final
solution uses information and tools introduced earlier, without new mandatory
cast, side quests or technical knowledge.

## Puzzle dependency chain

```text
Sam: pass + receipt
  → receipt identifies Mission batch
  → retrieve loft folder
  → assemble manifest; inspect origins, route and return stubs
  → select Golden Gate freight batch
  → test empty caddy
  → route label + viewer confirm Alcatraz
  → receive authorized return key
  → show pass; Pier 33 checks manifest + tester + key
  → crossing and Alcatraz ascent
  → HOLD upgrades/orders
  → isolate BUILD NEXT VERSION; wait for rack idle
  → test released caddies
  → match all three origin returns
  → transport/reinstallation montage
  → launch last tested MORROW; medallion and completion
```

## Persistence and acceptance invariants

- Save reconstructed-manifest state, empty-pallet discovery, confirmed Alcatraz
  route, held tools, upgrade hold, rack idle/release state, all three return
  assignments, restoration and chapter completion.
- Revisit, reload and repeated clicks cannot reauthorize orders, restart a held
  upgrade, recreate a returned caddy, duplicate items or repeat the medallion.
- A return requires completed rack stop; interface progress alone must not
  bypass the story state. Independent returned batches remain returned.
- Retain one shared player/profile/backpack across Early, SF, map travel and
  reload. Story state belongs to SF content within that shared world.
- Every required clue is inspectable or recoverable. Wrong item uses, document
  arrangements and selector choices provide useful feedback and permit retry.
- Required captions and text labels accompany visual stamp, tester and origin
  cues. The player never needs prior RAM/AI knowledge.
- No story deadline, random fog gate, timed release window, live AI dependency,
  crate-pushing simulation, moving-platform finale or vehicle simulation is
  required by this treatment.
- Build the classic waterfront to the accepted visual standard before expanding
  production. The next content slice is Mission alley → workshop → loft → receipt
  use → manifest assembly → card inspection → save/reload; then author bridge
  and Alcatraz using the same interaction and state contracts.

Target: seven compact rooms, three connected puzzles and roughly 30–40 minutes
of first-time play. That duration is a production target requiring playtesting,
not a measured result for the current one-street build.
