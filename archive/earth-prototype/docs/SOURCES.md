# Source and asset register

Updated: November 26, 2026.

## Current baseline

No external map, imagery, building, cultural, or Poptropica game dataset has been imported for M1. Its scenes are fictional and compressed; its placeholder artwork is created in code. The references below are a research plan, not a claim that their content has been fetched, licensed for this project, or incorporated into the build.

Do not access the user's Notion `Journal` page or its descendants. This project does not require personal Notion content.

## Planned geographic and cultural sources

| Source | Intended purpose | License/provenance work before import | M1 status |
| --- | --- | --- | --- |
| [Natural Earth](https://www.naturalearthdata.com/downloads/) | Atlas country outlines and broad physical geography. | Record dataset/version and [public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/); preserve geographic label decisions. | Not imported. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Reference selected streets, building footprints, waterfronts, and transport. | Record extract boundary/date, source service, required attribution, and applicable ODbL obligations for resulting databases. Do not assume rendered map tiles are freely redistributable. | Not imported. |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) | Stable place identifiers, coordinates, names, and research links. | Record entity IDs, revision/retrieval date, and [CC0 structured-data terms](https://www.wikidata.org/wiki/Wikidata:Licensing). Verify narrative facts using underlying sources. | Not imported. |
| [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) | Architectural, landscape, clothing, and object references; selected licensed media if needed. | Record each file's author, source page, license/version, required credit, modifications, and reuse scope. A site's general presence does not license every file. | Not imported. |
| [UNESCO World Heritage](https://whc.unesco.org/en/list/) | Leads for significant places and cultural/historical context in later countries. | Identify the source of each claim; inspect terms separately before using images or text. | Not imported. |
| SF/local authorities, museums, libraries, and transit operators | Neighborhood history, geography, transport details, and locally grounded references. | Discover and verify specific primary pages for M2; log facts and media rights separately. No particular institution's content is selected yet. | Research pending. |
| Local writers, artists, residents, and playtesters | Regional accuracy, language, humor, and everyday life. | Record contributor consent, credit preference, asset rights, and changes made following review. | Review pending. |

## Classic-game research references

| Reference | Purpose | Boundary |
| --- | --- | --- |
| [Flashpoint Poptropica documentation](https://flashpointarchive.org/datahub/Legacy_Poptropica_Support) | Locate preserved classic-era behavior for movement and interaction study. | A reference link, not a runtime dependency or redistribution permission. No game files imported. |
| [IslandEngine](https://github.com/42-AH/island-engine) | Understand the historical island/content model. | Not the chosen runtime. Do not import original-game assets or depend on Flash/SWF/Ruffle. |
| User-provided [Karpathy inspiration](https://x.com/karpathy/status/2125779541952246039) and [Thijs inspiration](https://x.com/thijs/status/2122416145517117463) | Geographic game-world generation and reusable creation pipeline as concept references. | Retain as supplied references; no post text, attached media, or underlying datasets imported. |

The URLs above originated in the project conversation. Their availability, current terms, and specific suitability must be checked when the corresponding research/import work begins.

## Required register fields for every import

Use an asset/data record with: internal ID; destination; source URL and source identifier; publisher/creator; retrieval date and version; saved snapshot/checksum; facts or files used; license and license version; attribution text; changes made; reviewer; approval status; output files; and refresh policy. Record private contributor contact details separately from public credits.

For example, a future OSM extract would have an exact bounding box, extraction date, stored source file, transformation steps, and the attribution delivered with the game. An architecture photograph used only for artist reference should be marked as reference-only; it should not silently enter the distributed asset directory.

## Build and release rules

- Convert reviewed research into versioned destination content during development. The live game must not depend on third-party research APIs to finish a quest.
- Keep source snapshots and editable original art distinct from optimized game assets. Rebuilds should be reproducible.
- Record factual statements and invented story elements separately. Do not present fictional scene layouts as an accurate street map.
- Review place names, boundaries, translations, and cultural details with relevant contributors as coverage expands.
- Generate public credits from records for assets/data actually shipped. Resolve incompatible or unclear rights before adding an asset to a release build.
- Review final branding and visual expression before public release. The working repository name does not establish affiliation or rights to Poptropica.
