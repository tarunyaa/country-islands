# Workspace and native shell cleanup verification

Verified November 27, 2026 against the compiled native production build.

## Source organization

- Active native game moved intact from `native-poptropica/` to `native/`.
- Preserved Flash/reference host moved intact to `legacy/`, including existing
  modified and untracked diagnostic work. The original SWF hashes still match.
- Earlier Phaser project moved intact to `archive/earth-prototype/`; its Git
  history and source assets remain available. Old captures live under
  `evidence/earth-prototype/`.
- Native `main.ts` bootstraps the app. `app/shell.ts` owns title, loading,
  HUD, menus, map, travel and fullscreen UI; `app/game.ts` coordinates gameplay.
  Shell styles moved without changing their declarations.
- Map thumbnails and item icon URLs are island content. The shell has no
  Early-versus-SF asset-path branch. Registry checks validate these assets.
- Offline extraction scripts resolve the relocated sibling legacy library.
  The native hosting project ID and guest database names are unchanged.

## Checks

- 98 native automated tests pass; strict TypeScript and Vite build pass.
- 35 legacy-host tests and its production build pass after relocation.
- Extractor Python syntax, source-map/library paths and preserved framework/City2
  SWF hashes verified. FFDec regeneration was not rerun for a folder move.
- Local Markdown targets and root npm forwarding targets validate.

## Compiled-build browser route

Ordinary UI input verified these steps without injected state or debug controls:

1. A saved guest opens the shared title and resumes the SF street.
2. Menu opens, Title Screen returns to the shared title, and Returning Player
   resumes the same room.
3. Clicking Sam approaches normally, advances his dialogue and grants a pass.
4. The world map hides the HUD and blocks gameplay during map/travel screens.
5. Blimp travel reaches Early Poptropica with the pass still in the backpack.
6. A real reload returns to the guest title; Returning Player restores Early
   and the Festival Pass.
7. A separate local origin with no saved guest shows only New Player. Clicking
   the logo keeps that fresh state; a named new guest enters Early Main Street.

No browser warnings or errors were recorded in the checked local session.
The initial fresh-title logo action and map-close-during-departure paths have
explicit guards. The refactor clears pending clicks and automatic approaches
when opening overlays. Existing save-failure and conflict tests continue to pass;
network/storage faults were not manually injected in this browser run.

## Scope

Gameplay remains four Early rooms and one SF street. This cleanup adds no new
country districts, complete original creator, real game accounts or cloud saves.
Private Site sign-in remains separate from browser-local game identity.
