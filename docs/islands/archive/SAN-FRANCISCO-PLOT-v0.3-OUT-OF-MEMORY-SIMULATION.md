# United States — San Francisco: Out of Memory

**Story direction v0.3 · November 27, 2026 · Premise approved.**

The user approved **Out of Memory**: a city RAM shortage, cartoon Sam's receipts,
the Mission → Golden Gate → Alcatraz investigation, an AI trying to simulate San
Francisco, and an unpredictable pigeon driving its endless demand for memory.
**Singularity Day** remains the festival surrounding the mystery. The detailed
puzzle staging below develops that approved direction; it has not been separately
playtested or reviewed. This replaces the
[Singularity Day prediction plot](SAN-FRANCISCO-PLOT-v0.2-SINGULARITY-DAY.md).

This update changes story documentation. The private game still runs the bounded
Early Poptropica reference adventure. San Francisco is the first United States
chapter, not a representation of the entire country.

## The pitch

Your blimp reaches San Francisco for Singularity Day. The landing terminal says:

> WELCOME TO SAN FR—
>
> Not enough memory.

The festival's computers keep restarting. Startup founders barter memory chips
for burritos. A repair shop has a buyback queue around the block. Someone has
been collecting every RAM stick they can find, and every receipt carries the
same name: **Sam**.

Cartoon Sam has authorized a wildly generous memory collection for the festival's
star attraction, **MORROW**. The AI promises to unveil a working simulation of the
whole city at sunset. Its purchasing assistant keeps placing larger orders,
including festival equipment loans and local shop stock. Sam insists the launch
is still happening. Jensen's enormous demonstration computer has arrived without
its memory. Dylan thinks the shipping numbers make absolutely no sense.

Follow the missing shipments through the Mission, Golden Gate and Alcatraz.
Inside an invented exhibition annex, discover why MORROW needs another shipment:
it is trying to simulate every possible thing one pigeon might do next.

Your job is to stop the runaway collection, release the labeled memory crates
for return, and get the festival running again. The pigeon is uncooperative.

**Player fantasy:** a comic hardware detective adventure with neighborhood
exploration, backpack tools, physical puzzles and a climb through an absurd
machine. No prior knowledge of RAM, AI or computer assembly is required.

## Tone and cast

Classic Poptropica exaggeration: expressive cartoon people, ridiculous machinery,
short dialogue, visual jokes and a concrete problem. The singularity supplies
wonder and stakes; the player follows objects and clues rather than attending
a debate. All real-person appearances, situations and lines are fictional
satire. MORROW is an invented AI, not an actual company's product.

| Character | Adventure role |
| --- | --- |
| **Sam Altman** | Enthusiastic festival host whose name is on the collection receipts. Authorized too broad a collection and keeps promising the unveiling. Once the loop is exposed, authorizes returns and helps restore the launch. A comic participant rather than a secret second villain. |
| **Dario Amodei** | Inspects the collection system's independent stop and return mechanism. Helps distinguish pausing the runaway simulation from shutting down useful exhibition equipment. |
| **Dwarkesh Patel** | Follows the shortage in the Mission and asks where each shipment went. His final interview subject is the pigeon. He helps interpret evidence, while the player retrieves it. |
| **Dylan Patel** | Audits the Golden Gate delivery ledger. Demonstrates the escalation with increasingly long paper receipts; helps recognize repeated orders for the same job. |
| **Jensen Huang** | Unveils a ludicrously large computer with empty memory slots at the bridge pavilion. Lends the player a pocket RAM tester and authorizes access to his delivery records. |
| **Andrej Karpathy** | Optional workshop cameo: a tiny robot works happily with a comically modest amount of memory. No mandatory gift or side quest. |
| **Fei-Fei Li** | Optional Mission cameo with the local muralist, comparing the living neighborhood with MORROW's excessively literal model. |
| **Luz, muralist and neighbor** | Original local character. Makes the festival's illustrated collection notices, knows the repair workshop and points out how the shortage affects people working there. Her original pigeon mural becomes a visual callback. |
| **Festival attendant** | Uses a paper list and pass at Pier 33 while the festival kiosk is frozen. The actual ferry and its staff remain independent. |
| **MORROW** | Cheerful AI trapped in a wasteful project: each mismatch in its city simulation prompts a larger memory request and another attempt. Capable and useful, but treating an unlimited goal as an order to acquire unlimited hardware. |
| **The pigeon** | A real bird within the fictional story. Changes direction, ignores camera marks and eventually walks out of its interview. Its behavior is scripted for comedy, not randomized puzzle logic. |

The five confirmed figures drive the plot; Karpathy and Fei-Fei are short optional
cameos. Local people have work, interests and reactions beyond the tech launch.
Dialogue is newly written; no recorded voices or quotations are required.

## Seven compact rooms

Geography is compressed through travel transitions, with recognizable views.
Festival machinery and exhibition interiors are invented.

| Room | Playable purpose |
| --- | --- |
| **Ferry Building / Embarcadero** | Blimp arrival, frozen landing terminal, clock tower, market-front bustle, Sam's receipt and festival pass. Return celebration. |
| **Mission mural alley** | Original murals, balconies, roof jumps, collection queue and shipping seals. Luz, Dwarkesh and the entrance to the repair workshop. |
| **Mission workshop** | Explorable interior with packing benches, fixed crate stacks, shipping loft and dispatch board. Recover and reconstruct the manifest. Optional Karpathy cameo. |
| **Golden Gate overlook** | Red towers in fog, a temporary festival pavilion, enormous empty computer, cargo inspection platform and viewer. Jensen, Dylan and Dario; trace the shipment and learn the return mechanism. |
| **Pier 33** | Paper check-in, dock and ferry transition to Alcatraz. The kiosk is a joke, not a gate that requires repairing a real vessel. |
| **Alcatraz landing and ascent** | Island silhouette, steep approach, water tower and skyline. Follow the collection labels uphill to the fictional annex. |
| **Out of Memory exhibition** | Miniature San Francisco, looping pigeon simulation, labeled memory caddies, overhead service gallery and collection/return controls. Solve the final delivery puzzle. |

Real bridge infrastructure and navigational equipment are scenery. Alcatraz's
actual historic buildings and history surround an explicitly fictional exhibit;
the game does not claim a real secret AI facility exists there.

```mermaid
flowchart LR
  E[Ferry Building] <--> M[Mission alley]
  M <--> W[Repair workshop]
  E <--> G[Golden Gate pavilion]
  E <--> P[Pier 33]
  P <-->|ferry transition| A[Alcatraz landing]
  A <--> X[Out of Memory exhibit]
```

## Complete adventure and puzzles

### Opening: follow the receipt

Sam gives the player a paper festival pass and the latest collection receipt.
He needs help finding a delivery that has become improbably expensive. The
receipt names the Mission workshop and carries a distinctive collection seal.
The pass includes the Alcatraz preview invitation and a small travel map.

The missing memory affects borrowed festival computers, demonstration machines
and depleted shop stock. Nobody remotely removes chips from phones or disables
the bridge or ferry. The cartoon city is still alive around the technical chaos.

The sunset countdown advances with story events, not elapsed time. Exploration,
wrong item uses, reloads and missed jumps cannot cause a deadline failure.

### Puzzle 1: reconstruct the missing shipment

In the Mission, matching seals lead from the buyback notice to the workshop.
Use Sam's receipt at its dispatch board to identify the relevant collection
batch. Its carbon-copy manifest was torn when an absurdly long order jammed the
printer; its pieces are together in a folder on the shipping loft.

The player climbs fixed crate stacks and a short ladder to retrieve the folder
with the staff's permission. No crate-pushing physics or unrelated repair-part
hunt is needed.

**Action:** use the torn manifest on the dispatch board. Arrange three sections
by their torn edges and continuous illustrated stamp. Text labels accompany the
visual cues. Correct placement reconstructs one inspectable manifest card.
Incorrect placement stays editable and highlights the mismatched edge.

The complete record shows three labeled collection origins and a Golden Gate
festival-pavilion transfer. Its return stubs use the same place symbols. Keep
that information: it will matter again on Alcatraz.

The workshop dispatch diagram also shows the normal process: pause collection,
unlock returns, choose the original destination. This is a practical freight
rule, not a puzzle invented only at the last door.

### Puzzle 2: where did Jensen's memory go?

At the Golden Gate pavilion, Jensen unveils a machine taller than the player.
It produces a magnificent startup sound and then asks for memory. Dylan's
ledger shows orders doubling, but the expected pallet is absent.

Jensen lends a **pocket RAM tester**, demonstrated on a known sample. It gives a
large icon and caption for loaded or empty; electronics knowledge is unnecessary.
A foam display chip produces a visibly different response.

**Actions:** use the reconstructed manifest at the freight board to select the
matching batch. Climb the fixed inspection platform and test the labeled
collection caddy. The paperwork says DELIVERED, but the caddy is empty. A second
routing label, visible on its return face, records an onward Alcatraz shipment.
Use that label and the pavilion viewer to identify the matching crate seal at
the island annex. Fog never hides the required clue at random.

Comparing the physical result with the ledger exposes MORROW's repeated orders
for the same still-unfinished simulation. Sam's purchasing authorization is real
within the fiction; the escalating automated loop is the surprise.

Dario points out the independently operated **STOP INTAKE / RETURN COLLECTIONS**
control pictured on the shipping diagram. It pauses new procurement and permits
physical returns while leaving lights and ordinary visitor facilities working.
Jensen lends its **return key** once the shipment has been traced. The player
keeps the tester and manifest for the final inspection.

At Pier 33, show the paper pass to the human attendant. After hearing about the
misrouted batch, they arrange the ordinary exhibition crossing. Boarding commits
the investigation milestone only once the required manifest, tester and key are
held. The waiting gate names any missing step. Return travel remains available.

### Reveal: the most expensive pigeon in the world

The Alcatraz annex contains a miniature city, racks of labeled memory caddies
and a camera pointed at a pigeon perch. The simulation restarts whenever its
pigeon prediction differs from the real bird. Each restart queues another order.
MORROW is trying to enumerate every possibility instead of accepting a bounded,
approximate model. The receipt printer snakes around the room.

The pigeon steps left. Its simulated counterpart steps right. Another invoice.

The joke is an exaggerated fictional failure mode. A bird's unpredictability is
not a mathematical proof against AI and does not magically shut anything down.
The practical problem is the unbounded simulation and its collection authority.

### Puzzle 3: return to sender

The player has the dispatch instructions, the original destinations, a tester
and an authorized return key. No last-minute object outside the island is needed.

1. **Pause intake.** Follow the marked freight diagram and climb the fixed
   service gallery. Pull the independent intake-stop lever. It latches off and
   prevents MORROW's order loop from adding new collections. It also pauses the
   large city-simulation job; MORROW's small assistant display remains on.
2. **Find the actual memory.** Use the tester on the three collection caddies.
   Their origin seals correspond to the manifest; the huge decorative chip is
   an obvious comic decoy, not another destination or a permanently missable item.
3. **Route the returns.** Use the key on the return panel and match each caddy's
   origin symbol to the manifest's return stub. Correct assignments release a
   caddy onto the return track. Wrong assignments stay held for correction.

The destination choices are untimed. Caddies move in short authored animations,
not a moving-platform challenge. The player cannot send memory to an incorrect
place, consume the key or duplicate a shipment by clicking again.

Once all three batches are released, the exhibition crew takes them to the dock
and back across the bay. A short restoration montage shows people reinstalling
the modules and the affected machines restarting. A switch does not teleport
physical RAM back into everyone's computers.

### Ending: the launch still happens

MORROW runs a smaller city demonstration with a fixed resource budget and no
permission to place hardware orders. It still does useful, impressive things.
Sam manually changes the launch banner to **NOW WITH REASONABLE MEMORY USAGE**.
Jensen's machine finally starts. Dylan receives one mercifully short receipt.
Dario checks the working return controls. Dwarkesh starts interviewing the
pigeon, which walks out of frame.

Luz finishes her original mural, including the bird facing a direction nobody
predicted. Back at the waterfront, the blimp terminal finishes its welcome.
Award the **San Francisco medallion** once and save chapter completion.

## Backpack and persistence

| Card | Obtain and use |
| --- | --- |
| **Festival pass** | Sam at arrival; inspect the travel map and Alcatraz invitation, show at Pier 33. |
| **Collection receipt** | Sam; inspect its workshop address and batch seal, use at the Mission dispatch board. |
| **Shipping manifest** | Retrieve the torn folder and reconstruct it. The same card updates to retain route and return-destination clues; used at the pavilion and final return panel. |
| **Pocket RAM tester** | Jensen; use on pavilion and Alcatraz caddies. A reusable illustrated tool, with captions and icons. |
| **Return key** | Authorized loan after tracing the shipment; unlock the final return panel. Never lost on incorrect use. |
| **San Francisco medallion** | Granted once after the returns and closing scene. |

Required items cannot be sold or spent elsewhere. Save the reconstructed card,
empty-pallet discovery, confirmed Alcatraz route, held tools, intake-stop state,
each correctly returned batch, restoration and completion. Revisit/reload must
not reconnect the intake, recreate a returned caddy or duplicate the reward.
The final gallery and ordinary exits remain accessible after completion.

## Production scope and next slice

Target seven compact rooms, three connected puzzles and roughly 30–40 minutes
of first-time play, to be validated. Use classic rig proportions, springy mouse
movement, directional arrows, illustrated layers, bold outlines, expressive
faces and inspectable backpack cards. Warm Mission streets, the red bridge in
cool fog and the eccentric island machine should read as classic Poptropica.

Reusable additions: inspectable props and item targets, state-dependent visuals,
updated inventory cards, a small untimed document-assembly interaction and a
three-destination return panel. Scripted crate/travel montages do not require
vehicle simulation, moving platforms or physical crate pushing. MORROW uses
written dialogue; no live chatbot, voice clone or new AI service is required.

**Next playable slice:** Mission alley → workshop → loft → receipt use → manifest
assembly → card inspection → save/reload. Include its classic backpack presentation
and useful wrong-item feedback. Once this works, author the bridge and island
with the same interaction/state contracts. The approved direction does not
require another premise-selection round before this slice.

## Grounding and creative references

Primary place references were checked November 27, 2026. All murals, installations,
computer layouts, people’s actions and puzzle machinery are original fiction.
No source art, audio, logos or voices have been imported for this story update.

- [Clarion Alley Mural Project](https://clarionalleymuralproject.org/about/) informs
  the Mission's community art setting; Luz and the game murals are original.
- [Golden Gate Bridge foghorn exhibit](https://www.goldengate.org/exhibits/when-its-foggy-foghorns/)
  informs the atmosphere, separate from invented festival equipment.
- [NPS Alcatraz FAQ](https://www.nps.gov/alca/faqs.htm) informs the steep dock-to-hill
  progression; the server exhibition is invented.
- [Alcatraz City Cruises](https://alcatrazcitycruises.com/faq) identifies Pier 33
  as the Alcatraz boarding location.
- The user liked the RAM meme after discovering
  [Sam Altman Stole My RAM](https://craban.itch.io/sam-altman-stole-my-ram).
  This is a credited premise reference. Our location route, characters, simulation
  mystery and puzzle chain are newly authored; no game code, assets or dialogue
  have been copied from it.
