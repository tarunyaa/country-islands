# Asset and reference audit

Checked: November 26, 2026. This records pages and license text actually reviewed during the classic-fidelity correction. It is not a legal clearance of an exact commercial recreation.

The user subsequently authorized original-asset use in the private prototype, with rights work deferred. A small set of individual original character/interface vector files was then retrieved from a public preservation repository for SVG export. No full game archive, music collection, or font binary was downloaded. This authorization changes the prototype implementation route; it does not establish a license from the original rights holder.

## Authorized private prototype source set

The 21 selected SWFs total 159,189 bytes and are saved temporarily under `/private/tmp/poptropica-reference-assets/`. They contain original head, eye, hand, body, foot, speech-bubble, cursor, HUD, inventory, and login/loading vectors. They are exported as graphics; no Flash runtime is added to the game. Per-file URLs, repository revision, SHA-256, byte size, and unresolved rights status are recorded in `LEGACY-REFERENCE-SOURCES.json`. Exported assets adopted by the build must also appear in `public/assets/legacy/manifest.json`.

The source is [Sunrise Games' public Poptropica preservation repository](https://gitlab.com/sunrisemmos/poptropica/assets). That mirror establishes file provenance, not an original rights-holder license. A live `poptropica.com/haxe/...` character ZIP URL was tested but redirected to HTML, so that response was not used as a game asset. Blimp Journey's images were inspected and identified as fan-game artwork, not original Poptropica sprites, and were not imported.

The original Poptropica wordmark has separately been added by the project lead from Wikimedia Commons with its source, label, and checksum recorded in the build's legacy manifest. The table below retains the license findings from the research phase; original game references marked “not imported” describe that phase, before the subsequent private prototype source retrieval above.

## Reuse classifications

| Candidate | Primary evidence reviewed | Classification for this project | Import status |
| --- | --- | --- | --- |
| **Blimp Journey code** | [Author's repository](https://github.com/allendawodu/blimp-journey) and [actual MIT license](https://raw.githubusercontent.com/allendawodu/blimp-journey/main/LICENSE). License copyright is 2025 Allen Dawodu. The README invites people to use the abandoned software to make their own islands. | **MIT software candidate.** Preserve copyright and permission notices with copied/adapted code. Godot project; not a drop-in Phaser library. Review any selected files, dependencies, and notices before incorporation. | Not imported. |
| **Blimp Journey artwork, music, and other media** | Same repository; README acknowledges additional contributors. Supplementary [PHB report on the creator's announcement](https://poptropi.ca/2025/05/20/blimp-journey-baton/) identifies story, music, and artwork contributions. | **Per-asset provenance review pending.** The verified MIT text covers the author's software and associated documentation; this audit has not inspected every media file or established contributor/third-party rights for each asset. Do not report a blanket Poptropica-art license based on the root software license. | Not imported. |
| **Poptropica: Legends preview collection** | [Creator's site](https://www.poplegendsgame.com/) identifies original assets/IP as copyright 2024 Beyond the Box Studios. The [PHB fan-game page](https://poptropi.ca/tag/fan-game/) links screenshots showing cursors, item cards, backgrounds, characters, and a main menu. | **Visual reference; no reuse grant located.** “Curated collection of assets” describes a development preview in this article. It is not an offered downloadable asset library with a checked redistribution license. | Not imported. |
| **Original Poptropica art, sprites, logos, loading screens, sound, and game files** | [Official game](https://www.coolmathgames.com/0-poptropica), [official FAQ](https://www.coolmathgames.com/0-poptropica/faq), and the archive-dependent projects below. | **Reference only; no broad copying/redistribution license found in the reviewed sources.** Publicly reachable files, a fan mirror, preservation hosting, or a disclaimer do not establish such a grant. | Not imported. |
| **Poptropica Legacy** | [Maintainer repository](https://github.com/andrewleewiles/poptropica-legacy). Reviewed root provides a README and version metadata; no root license is displayed. | **Preservation/reference lead; not a cleared runtime or asset source.** A fan maintainer's archive link does not establish rights to redistribute the original game's creative material. | Not imported. |
| **IslandEngine** | [Author's repository/readme](https://github.com/42-AH/island-engine). It explicitly runs original AS2/AS3 game files through Ruffle and downloads the Poptropica archive during setup. | **Do not adopt for this modern browser implementation.** It requires original Flash content and tools and is a Windows offline editor. Its technical usefulness does not resolve the original assets' rights. | Not imported or installed. |
| **Bangers font** | [Google Fonts source directory](https://github.com/google/fonts/tree/main/ofl/bangers), [metadata](https://raw.githubusercontent.com/google/fonts/main/ofl/bangers/METADATA.pb), and [font-specific OFL text](https://raw.githubusercontent.com/google/fonts/main/ofl/bangers/OFL.txt). | **Reusable font candidate under SIL OFL 1.1.** A comic display face for a title or short button label. Bundle copyright/license notices with the font; follow OFL rules for redistribution and modifications. It is not a verified match for the original game's font or logo. | Not imported. |
| **Comic Neue font** | [Google Fonts source directory](https://github.com/google/fonts/tree/main/ofl/comicneue), [metadata](https://raw.githubusercontent.com/google/fonts/main/ofl/comicneue/METADATA.pb), and [font-specific OFL text](https://raw.githubusercontent.com/google/fonts/main/ofl/comicneue/OFL.txt). | **Reusable font candidate under SIL OFL 1.1.** A legible handwritten candidate for dialogue/card text. Preserve copyright/license notices. It is not claimed to be the original game's typeface. | Not imported. |
| **System font fallback** | The local stylesheet currently requests Trebuchet MS, Arial, and generic sans-serif; some headings request Arial Rounded MT Bold. | **CSS font-family references only.** No font binary is copied by naming installed fonts. Availability and exact appearance vary by operating system. A fallback stack does not establish pixel-identical typography. | CSS references already present; no binary imported by this audit. |

## Actually reusable font files

These filenames were confirmed in the primary Google Fonts directories and metadata. They offer a usable typography route without an uncertain commercial font download:

- Bangers: `Bangers-Regular.ttf` in [the source directory](https://github.com/google/fonts/tree/main/ofl/bangers).
- Comic Neue: `ComicNeue-Regular.ttf` and `ComicNeue-Bold.ttf` in [the source directory](https://github.com/google/fonts/tree/main/ofl/comicneue).

Before adding either, save the exact binary and its font-specific `OFL.txt` together, record the commit/retrieval date and checksum, and visually compare it at the actual dialogue/card size. These are optional candidates, not a reason to change working system typography during an unrelated fix.

No Poptropica-specific image pack with a checked broad reuse grant was found. Generic environment packs were not selected: mismatched stock scenery would not solve this project's fidelity requirement.

## Additional art research

[HPuterpop/Andrew Wiles' original character-design essay](https://poptropi.ca/2025/05/12/draw-poptropican/) is useful for understanding his own design process and the distinction between simple in-game avatars and more humanoid promotional interpretations. It emphasizes the classic lack of a nose, protruding eyes, and large head/body ratio. This is an artist's analysis and visual reference, not an art-reuse license or official specification.

[Christopher A. Barney's GDC 2013 presentation](https://media.gdcvault.com/gdc2013/slides/822751%20Christopher_Barney_100000000_Friends_You.pdf) is a primary period source by a Poptropica engineer/game designer. Its screenshots can guide later side-by-side review. No screenshot has been turned into a shipped game asset.

## Scope and remaining checks

- Exact original typography has not been identified and cleared. Do not obtain a font from an unofficial download site and assume it is freely redistributable.
- A full Blimp Journey asset audit would inspect its file tree, third-party notices, source files, and individual media provenance. The current finding establishes a software-license candidate, not completed media clearance.
- Original Poptropica identity/art would need an applicable permission or license before being bundled as original-game content. No such permission was supplied or found in this review.
- Record every adopted external item in `SOURCES.md` with source, creator, exact file, license/version, attribution, modifications, and build output. Reference-only material must not enter the distributed asset directory.
- This audit does not establish trademark clearance or legal approval of the resulting overall visual expression. It keeps the implementation grounded in verified source permissions and newly created assets.
