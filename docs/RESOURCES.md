# Resources and provenance

This register records the project's development inputs and research references as
of November 27, 2026. It distinguishes resources actually imported or used from
alternatives, user-supplied links, and future candidates. The linked evidence
documents describe the limits of each observation; this list is not a claim that
every linked game, video, page, or feature was fully tested.

- [GitHub repository: tarunyaa/country-islands](https://github.com/tarunyaa/country-islands)
- [Current private native game](https://classic-native-city2.sugarystrawberry6.chatgpt.site/)
- [Historical Flash/Ruffle baseline](https://classic-island-baseline.sugarystrawberry6.chatgpt.site/)
- [Historical first Earth prototype](https://earth-islands-first-adventure.sugarystrawberry6.chatgpt.site/)

The active implementation is `native/`. The other deployments are historical
references and are not the current product. Their URLs are retained without a new
availability check.

## 1. Primary preservation package actually used

| Resource | Role and evidence |
| --- | --- |
| [Flashpoint Legacy Poptropica support guide](https://flashpointarchive.org/datahub/Legacy_Poptropica_Support) | Located the preserved classic AS2 package and explained the preservation route. |
| [Internet Archive collection metadata](https://archive.org/metadata/poptropica-gamezips) | Package identification, archive size, and metadata checksums. |
| [AS2 May 2023 GameZIP](https://archive.org/download/poptropica-gamezips/AS2/83e1b5e7-4282-4bbd-868e-dcfa965e4abf.zip) | Actual downloaded and inspected package used by the legacy baseline and offline native extraction. |

The downloaded archive is 218,834,123 bytes. Its recorded SHA-256 is:

```text
9d17bce55743ccef694f6ebb92ade30bfae17073ef1b6c12463e5e66186cc1cd
```

The local origin root is `legacy/library/content/www.poptropica.com/`. It
contains compiled SWFs, configuration and supporting game files, including
`framework.swf`, `char.swf`, `gameplay.swf`, Early scene files, costumes, items,
and the travel map. It is not a clean official engine SDK or the original FLA
authoring project. Downloaded packages and the raw library are ignored by Git;
follow the [legacy setup instructions](../legacy/README.md) when needed.

Canonical package records:

- [Source audit](../legacy/source-audit.json): exact package identity and observed baseline checks.
- [Library inventory](../legacy/library-manifest.json): file paths, sizes and hashes.
- [Library audit](../legacy/docs/LIBRARY-AUDIT.md): archive verification and serving layout.
- [Source identifiers](../legacy/docs/reference/library-identifiers.json): island/room identifiers and source file mapping.
- [Recovered Early source map](../legacy/docs/reference/early-source-map.md) and [machine-readable map](../legacy/docs/reference/early-source-map.json).

## 2. Extraction tools and artwork actually used

### Offline extraction

- [JPEXS Free Flash Decompiler 26.5.0](https://github.com/jindrapetrik/jpexs-decompiler/releases/tag/version26.5.0): pinned tool used to inspect ActionScript, export vector artwork, and recover display-list matrices and timelines.
- The recorded extraction runtime was a temporary Temurin JRE 21.0.13.1+2 installation. Java and FFDec are development tools, not browser runtime dependencies.
- [Native character extraction notes](../native/docs/character-notes.md), [room notes](../native/docs/room-notes.md), and [adventure asset notes](../native/docs/adventure-assets.md) describe what was recovered, how to regenerate it, and deliberate omissions.

The native browser loads SVG/JSON and executes TypeScript compiled to JavaScript.
It does not execute the source SWFs or use Ruffle.

### Preserved original artwork and current provenance

| Current record | What it covers |
| --- | --- |
| [Character rig and source register](../native/public/assets/character/classic-avatar.json) | AS2 character part sources, source hashes, original matrices, animation frames and exported symbols. |
| [City2 provenance](../native/public/assets/city2/provenance.json) | Main Street artwork and recovered room geometry. |
| [Early rooms provenance](../native/public/assets/early/provenance.json) | Museum, Jamestown, Pit, settler artwork, pig pickup and inventory art. |
| [Classic shell provenance](../native/public/assets/classic-shell/provenance.json) | AS2 logo/loading, blimp and map art, plus selected earlier AS3 HUD and font exports. |
| [San Francisco street provenance](../native/public/assets/islands/san-francisco/source-provenance.json) | Reused City2 scenery paths and new Ferry Building, clocktower, signs and related SVG paths. |
| [San Francisco map thumbnail provenance](../native/public/assets/islands/san-francisco/map-island-provenance.json) | Original cloud/land/shoreline geometry combined with newly drawn schematic SF landmarks and lettering. |

The current SF street is an authored SVG composition. It uses classic source
paths where documented and new landmark paths in the same visual vocabulary.
It is not recovered artwork from an original San Francisco island.

### Earlier individual Sunrise exports still relevant to the native shell

- [Sunrise public Poptropica asset mirror](https://gitlab.com/sunrisemmos/poptropica/assets).
- Source commit used: `7809b10c4dd14b9e5719b20ccacab3e6eaa191cd`.
- [Pinned HUD SWF](https://gitlab.com/sunrisemmos/poptropica/assets/-/blob/7809b10c4dd14b9e5719b20ccacab3e6eaa191cd/pop.sunrise.games/game/assets/ui/hud/hud.swf): map/backpack/save symbols retained in the native shell.
- [Pinned speech-bubble SWF](https://gitlab.com/sunrisemmos/poptropica/assets/-/blob/7809b10c4dd14b9e5719b20ccacab3e6eaa191cd/pop.sunrise.games/game/assets/ui/elements/speechBubble.swf): source of the embedded CreativeBlock BB font subset.
- [Historical exact per-asset source register](../archive/earth-prototype/docs/LEGACY-REFERENCE-SOURCES.json): all individual source URLs, pins and hashes, including character parts, login, loading, inventory and cursors.
- [Historical extraction manifest](../archive/earth-prototype/public/assets/legacy/extraction-manifest.json): exported part IDs, source hashes and modifications.

The native shell combines AS2 source artwork with a few earlier AS3 exports. It
should not be described as a complete recovered AS2 interface.

### Historical first prototype logo

- [Wikimedia Commons Poptropica logo file page](https://commons.wikimedia.org/wiki/File:Poptropica_Logo.svg).
- [Logo SVG file](https://upload.wikimedia.org/wikipedia/commons/4/44/Poptropica_Logo.svg).
- [Original source listed by that record](https://www.poptropica.com/books/ScavengerHunt_US.pdf).
- [Historical import manifest](../archive/earth-prototype/public/assets/legacy/manifest.json).

The current native logo instead comes from the preserved AS2 `framework.swf`.

### Historical asset status caveat

Current manifests record original-game artwork and the user-authorized private
prototype scope; no independent broad reuse license is asserted. The archived
[initial asset audit](../archive/earth-prototype/docs/ASSET-AUDIT.md) and
[initial source plan](../archive/earth-prototype/docs/SOURCES.md) describe an
earlier stage. Their statements such as “not imported” or “no game files
imported” do not describe the current native/legacy asset inventory. Use the
current provenance records above for present import status.

## 3. Gameplay, visual and authoring references reviewed

| Resource | What it informed and limits |
| --- | --- |
| [Official Coolmath Poptropica controls](https://www.coolmathgames.com/0-poptropica) | Pointer movement, jumping, exploration, NPCs and island travel. Current help is not evidence of every historic AS2 behavior. |
| [Official Poptropica FAQ](https://www.coolmathgames.com/0-poptropica/faq) | Inventory, Costumizer and dialogue concepts. Retained instructions do not prove a feature remains available in the current hosted game. |
| [Staff Early Poptropica tour](https://www.coolmathgames.com/0-poptropica/island-tour/early-poptropica-island) | Official setting and synopsis, not measured AS2 timing or compatibility. |
| [Staff 24 Carrot tour](https://www.coolmathgames.com/0-poptropica/island-tour/24-carrot-island) | Example of the classic favor → tool → access → larger mystery story structure. Plot/art were references rather than imported content. |
| [Christopher A. Barney's GDC 2013 presentation](https://media.gdcvault.com/gdc2013/slides/822751%20Christopher_Barney_100000000_Friends_You.pdf) | Period primary source by a Poptropica engineer/designer: side-scrolling adventures, per-island narratives, modular costumes and screenshots. Screenshots were not turned into shipped assets. |
| [Slanted Fish's Early Poptropica guide](https://poptropi.ca/island-help/early-poptropica/) | Written route, diagrams, item labels and dark-room directions. Guide-derived route, not a measured playthrough of the selected build. |
| [Lone Rider's Early Poptropica guide](https://poptropicanaid.wordpress.com/island-walkthroughs/early-poptropica-guide/) | Corroborated upper-world and return sequence. Search-returned text was inspected; direct fetch was unavailable. |
| [HPuterpop/Andrew Wiles' character-design essay](https://poptropi.ca/2025/05/12/draw-poptropican/) | Artist analysis of classic proportions, eyes and lack of a nose. A design reference, not an official specification. |
| [Historical walkthrough video candidate](https://www.youtube.com/watch?v=orBwmgmT-uk) | Fetch failed; not inspected. No fidelity, timing or playthrough claim is supported by this video. |

Local research/evidence:

- [Reference source register](../legacy/docs/reference/sources.json).
- [Written Early playthrough route](../legacy/docs/reference/EARLY-POPTROPICA-PLAYTHROUGH.md): operator aid; preparation is distinct from executed gameplay.
- [Source diagnostics](../legacy/docs/reference/SOURCE-DIAGNOSTICS.md).
- [Controller notes](../native/docs/controller-notes.md).
- [Character notes](../native/docs/character-notes.md).
- [Source/native comparison](../native/docs/source-comparison.md).
- [Historical classic-fidelity study](../archive/earth-prototype/docs/CLASSIC-FIDELITY.md).

## 4. Preservation alternatives and fan projects reviewed

| Resource | Role and import status |
| --- | --- |
| [IslandEngine repository](https://github.com/42-AH/island-engine) and [edit-an-existing-island section](https://github.com/42-AH/island-engine#edit-an-existing-island) | Reference for the historical engine/content relationship. Uses original Flash game content and Ruffle. Not installed or incorporated into the native runtime. |
| [Poptropica Legacy](https://github.com/andrewleewiles/poptropica-legacy) | Preservation/reference lead; not imported as this game's runtime. |
| [Poptropica Love play page](https://poptropica.love/play/) | User-supplied browser preservation comparison. Its complete runtime behavior was not established by the local records. The diagnostic sources below were specifically reviewed. |
| [Blimp Journey repository](https://github.com/allendawodu/blimp-journey) | Godot fan-game candidate inspected. Code and media were not imported. |
| [Blimp Journey MIT software license](https://raw.githubusercontent.com/allendawodu/blimp-journey/main/LICENSE) | Software license inspected; no blanket conclusion about every contributed media asset was made. |
| [PHB report on Blimp Journey](https://poptropi.ca/2025/05/20/blimp-journey-baton/) | Context on the project and story/music/art contributors. |
| [Poptropica: Legends](https://www.poplegendsgame.com/) and [PHB fan-game coverage](https://poptropi.ca/tag/fan-game/) | Visual references and project leads; no code or art imported. |

Poptropica Love diagnostic source references:

- [legacy-sol.mjs](https://poptropica.love/cloud/legacy-sol.mjs).
- [game-loader.js](https://poptropica.love/cloud/game-loader.js).

Those sources informed understanding of the old save encoding boundary and
timing. Their implementation was not copied. The project's own compatibility
behavior was tested against its pinned Ruffle build; see
[save compatibility evidence](../legacy/docs/SAVE-COMPAT.md).

## 5. Low-level compatibility sources used for the legacy baseline

These support the separate Flash/Ruffle reference host. They are not native game
runtime dependencies.

- [Ruffle 0.8.0 AS3 SharedObject implementation](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm2/globals/flash/net/shared_object.rs).
- [Ruffle 0.8.0 AVM1 AMF reader](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/amf.rs).
- [Ruffle 0.8.0 AVM1 SharedObject reader](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/globals/shared_object.rs).
- [Ruffle 0.8.0 MovieClip getURL implementation](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/globals/movie_clip.rs#L1555-L1565).
- [Ruffle 0.8.0 activation-local serialization](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/core/src/avm1/activation.rs#L2570-L2578).
- [Adobe AMF 0 specification](https://ossrs.io/lts/en-us/assets/files/amf0_spec_121207-ac97fd4db9408706cd816b681ca3918c.pdf).
- [Adobe AMF 3 specification](https://ossrs.io/lts/en-us/assets/files/amf3_spec_121207-5ec039969edc9d9b7cd53607ec3253d9.pdf).
- [Upstream LSO parser/writer](https://github.com/ruffle-rs/rust-flash-lso/tree/master/flash-lso/src).

The native source comparison also consulted Ruffle's
[AVM1 stage-object implementation](https://github.com/ruffle-rs/ruffle/blob/master/core/src/avm1/object/stage_object.rs)
and [Twips conversion](https://github.com/ruffle-rs/ruffle/blob/master/swf/src/types/twips.rs)
for coordinate quantization. These two URLs and the LSO source URL are mutable
`master` references, unlike the pinned `v0.8.0` links above.

Canonical local explanations:

- [Save compatibility](../legacy/docs/SAVE-COMPAT.md).
- [Navigation compatibility](../legacy/docs/NAVIGATION-COMPAT.md).
- [Private-host compatibility](../legacy/docs/PRIVATE-HOST-COMPAT.md).
- [Native source comparison](../native/docs/source-comparison.md).

## 6. San Francisco setting and plot research used

Current story: [Out of Memory](islands/SAN-FRANCISCO-PLOT.md).

| Resource | What it informed |
| --- | --- |
| [Clarion Alley Mural Project](https://clarionalleymuralproject.org/about/) | Community-directed Mission mural setting. Luz and the game's murals are original fictional content. |
| [Golden Gate Bridge foghorn exhibit](https://www.goldengate.org/exhibits/when-its-foggy-foghorns/) | Foggy soundscape and distinct signals. The game pavilion and puzzle are fictional. |
| [NPS Alcatraz FAQ](https://www.nps.gov/alca/faqs.htm) | Steep dock-to-hill ascent and recognizable geography. |
| [Alcatraz City Cruises FAQ](https://alcatrazcitycruises.com/faq) | Pier 33 boarding. The real Alcatraz ferry departure must not be mislabeled as the Ferry Building. |
| [Sam Altman Stole My RAM](https://craban.itch.io/sam-altman-stole-my-ram) | Existing RAM-meme game and comic premise context. No code or artwork reuse is recorded. |

Cast-role references recorded in an earlier plot revision:

- [Dwarkesh's about page](https://www.dwarkesh.com/about).
- [SemiAnalysis Dylan Patel profile](https://semianalysis.com/dylan-patel/).
- [Karpathy's site](https://karpathy.ai/).
- [Fei-Fei Li's Stanford profile](https://profiles.stanford.edu/fei-fei-li).

These inform distinct public professional roles. The game's actions, dialogue
and AI events are invented.

Historical references from the superseded cable-car plot:

- [Cable Car Museum](https://cablecarmuseum.org/museum.html).
- [SFMTA cable-car bell-ringing article](https://www.sfmta.com/blog/bells-behind-cable-car-bell-ringing-contest).
- [Musée Mécanique](https://museemechanique.org/).
- [NPS Golden Gate weather](https://www.nps.gov/goga/planyourvisit/weather.htm).

Archived scripts preserve research history, not the current story direction:

- [The Thirteenth Stop](islands/archive/SAN-FRANCISCO-PLOT-v0.1-THIRTEENTH-STOP.md).
- [Singularity Day](islands/archive/SAN-FRANCISCO-PLOT-v0.2-SINGULARITY-DAY.md).
- [Out of Memory simulation draft](islands/archive/SAN-FRANCISCO-PLOT-v0.3-OUT-OF-MEMORY-SIMULATION.md).

The current screenplay uses recursive self-improvement; the simulation twist was
explicitly superseded.

## 7. User-supplied references without established inspection evidence

These were supplied in the conversation. They are retained for the next model,
without claiming that their full contents were successfully inspected or that
their claims were verified during implementation.

- [Karpathy inspiration post](https://x.com/karpathy/status/2125779541952246039).
- [Thijs inspiration post](https://x.com/thijs/status/2122416145517117463).
- [Reddit discussion about Poptropica's future](https://www.reddit.com/r/Poptropica/comments/1fa04lf/breaking_news_the_end_of_poptropica_may_be_near/).
- [Reddit discussion about where to play Poptropica](https://www.reddit.com/r/Poptropica/comments/1f7kxol/where_can_i_play_poptropica/).
- [Reddit browser-port announcement](https://www.reddit.com/r/Poptropica/comments/1wfiype/i_ported_flashpoint_poptropica_to_the_browser/).
- [PHB old-island access guide](https://poptropi.ca/2021/04/30/protip-old-islands/).
- [Haxe community Flash-conversion hiring discussion](https://community.haxe.org/t/looking-for-remote-haxe-developer-with-experience-converting-flash-games-to-web-and-mobile/1776).

The X posts served as supplied concept references; no post text, attached media,
or underlying datasets were imported. Haxe was considered during the discussion;
the current implementation uses custom TypeScript and Canvas.

## 8. Proposed geographic data sources: not imported

These candidates were documented in the
[initial source plan](../archive/earth-prototype/docs/SOURCES.md). No automated
geographic import or world-generation pipeline has been built. Current SF room
art and collision geometry are authored, not generated from these datasets.

- [Natural Earth downloads](https://www.naturalearthdata.com/downloads/) and [terms](https://www.naturalearthdata.com/about/terms-of-use/): atlas-scale country boundaries and physical geography candidate.
- [OpenStreetMap data/attribution information](https://www.openstreetmap.org/copyright): selected street, waterfront, transport and building reference candidate.
- [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) and [licensing](https://www.wikidata.org/wiki/Wikidata:Licensing): stable place IDs, coordinates, names and research links candidate.
- [Wikimedia Commons reuse information](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia): per-file architectural/landscape reference and possible media candidate.
- [UNESCO World Heritage list](https://whc.unesco.org/en/list/): place/history research lead for later countries.

## 9. Font alternatives researched: not imported

- [Bangers source directory](https://github.com/google/fonts/tree/main/ofl/bangers), [metadata](https://raw.githubusercontent.com/google/fonts/main/ofl/bangers/METADATA.pb), and [font-specific OFL](https://raw.githubusercontent.com/google/fonts/main/ofl/bangers/OFL.txt).
- [Comic Neue source directory](https://github.com/google/fonts/tree/main/ofl/comicneue), [metadata](https://raw.githubusercontent.com/google/fonts/main/ofl/comicneue/METADATA.pb), and [font-specific OFL](https://raw.githubusercontent.com/google/fonts/main/ofl/comicneue/OFL.txt).

These were alternative display/dialogue font candidates, not verified classic
font matches. The shipped native shell currently uses the original-game
CreativeBlock BB subset recorded in its provenance.

## 10. Current stack documentation for future development

The following official/platform documentation is included as a practical starting
point for the next developer. These links are not claimed as historical research
sources inspected during the earlier work.

- [TypeScript documentation](https://www.typescriptlang.org/docs/).
- [Vite guide](https://vite.dev/guide/).
- [MDN Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API).
- [MDN IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).

## 11. Canonical local reading order

1. [Repository README](../README.md).
2. [Project goal](PROJECT-GOAL.md).
3. [Project specification](PROJECT-SPEC.md).
4. [Project status](PROJECT-STATUS.md).
5. [Native architecture](../native/docs/architecture.md).
6. [Country authoring contract](../native/docs/country-authoring.md).
7. [Current San Francisco screenplay](islands/SAN-FRANCISCO-PLOT.md).
8. [San Francisco verification](../native/docs/san-francisco-verification.md).
9. [Codebase cleanup verification](../native/docs/cleanup-verification.md).
10. Current asset provenance records in section 2 and source/evidence limitations in sections 1, 3 and 5.

