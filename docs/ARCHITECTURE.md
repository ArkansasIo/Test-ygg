# Architecture and Developer Guide

## Runtime overview

The repository is a Next.js App Router shell around a mostly vanilla-JavaScript browser game:

1. `app/page.tsx` renders a full-page iframe pointing to `/yggdrasil/index.html`.
2. `public/yggdrasil/index.html` defines the game screens, dialogs, style sheets, and loads `boot.js` plus the ES module `src/main.js`.
3. `main.js` creates the UI and coordinates the game runtime, state, events, narration, audio, and views.
4. `RPG` in `src/rpg.js` owns game state and game actions. Supporting modules hold data and focused rules.
5. The game accesses browser persistence through the `window.AuraSlice` adapter in `bridge.js`, backed by IndexedDB.

The game is static-file based under `public/yggdrasil`; do not move game imports into Next server components without considering the browser-only APIs they rely on.

## Repository map

| Path | Responsibility |
| --- | --- |
| `app/page.tsx` | Hosts the game in an iframe. |
| `app/layout.tsx` | Next metadata, viewport, fonts, and global style entry. |
| `public/yggdrasil/index.html` | Game document, screen shells, import map, and script/style entry points. |
| `public/yggdrasil/bridge.js` | Small compatibility adapter and IndexedDB key/value storage. |
| `public/yggdrasil/src/main.js` | UI orchestration, navigation, save-slot flow, input wiring, and lifecycle. |
| `public/yggdrasil/src/rpg.js` | Main RPG state machine: state creation/restoration, combat, progression, equipment, and actions. |
| `public/yggdrasil/src/rpg-content.js` | Data catalogues for stats, gear, spells, zones, foes, intents, companions, and related content. |
| `public/yggdrasil/src/character.js` | Ancestries, origins, gifts, and identity validation. |
| `public/yggdrasil/src/chronicle.js` | Prologue, campaign acts, side quests, and objective predicates. |
| `public/yggdrasil/src/rules.js` | Ability checks, D20 combat, and combat rule helpers. |
| `public/yggdrasil/src/economy.js`, `inventory.js`, `professions.js` | Local economy, inventory/storage, crafting, and profession rules. |
| `public/yggdrasil/src/adventure.js`, `hunts.js`, `expeditions.js` | Regional exploration, arena, hunts, and instanced activities. |
| `public/yggdrasil/src/rpg-views.js`, `menu.js`, `creator.js` | UI rendering, navigation definitions, and character creation UI. |
| `public/yggdrasil/src/runtime.js`, `creature-model.js`, `vertical-scroll.js` | Runtime coordination, creature presentation, and scrolling support. |
| `public/yggdrasil/src/localization.js`, `narration.js`, `soundtrack.js` | Language, device speech, and audio playback. |
| `public/yggdrasil/src/style.css`, `rpg.css` | Game-specific styles. |
| `public/yggdrasil/assets/` | Images, audio, and 3D models. |
| `public/yggdrasil/vendor/` | Bundled runtime helpers and media utilities. |

## State and persistence

The `RPG` instance is the authoritative in-memory state during play. Restoration validates and bounds saved values against current content catalogues, including equipment IDs, quest IDs, regions, and battle state. Preserve these validation boundaries when adding state fields or save migrations.

`main.js` reads/writes character and settings keys via the bridge. The bridge opens IndexedDB database `yggdrasil-chronicles`, object store `state`. Character data is browser-local; there is no server API or account service. The UI has five character slots.

When changing the serialized shape:

- Update fresh-state creation and restore logic in `rpg.js` (and the owning subsystem restore function where applicable).
- Keep legacy migration behavior in mind; `rpg.js` contains versioned state restoration.
- Validate untrusted persisted values. A local save should not be assumed structurally valid.
- Consider existing browser saves and slot switching when manually testing.

## Content and presentation conventions

- Keep authored data in the closest catalogue module rather than duplicating it in UI templates.
- Keep simulation/action rules in the owning system module; views should invoke actions rather than reimplement game rules.
- Follow existing IDs and references between zones, foes, gear, quests, and rewards. When changing an ID, search all `public/yggdrasil/src` references and saved-state restoration.
- Keep text concise enough for narrow screens and ensure added controls have accessible labels and keyboard/focus behavior.
- Avoid external images or media dependencies where a local asset is appropriate. Three.js is mapped from a CDN in `index.html`; other runtime features may similarly depend on browser capabilities.

## Development

From the repository root:

```bash
pnpm install
pnpm dev
```

The root Next page is the shell; the game itself is served at `/yggdrasil/index.html`. For a focused visual inspection, test the iframe page at a narrow mobile viewport as well as desktop. Browser storage is per origin; a different localhost port has a different save namespace.

The root `package.json` currently defines `dev`, `build`, and `start`; it does not define a test or lint script. Do not assume a formal automated game test suite exists.
