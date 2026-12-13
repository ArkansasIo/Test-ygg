# Yggdrasil Chronicles

**Yggdrasil Chronicles: The Shattered Realms** is a browser-based, single-player fantasy action RPG. Create a nameless traveler, explore four realms beneath a fractured world tree, fight turn-based encounters, build a character, and decide what becomes of the stolen bells.

> This repository contains the playable game and its Next.js hosting shell. The game runs locally in the player’s browser; it does not currently provide accounts, cloud saves, multiplayer, or a shared online economy.

## Play

Run the development server:

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Next.js (normally `http://localhost:3000`). The root page hosts the game at [`public/yggdrasil/index.html`](public/yggdrasil/index.html).

Node.js and pnpm are required. The game imports Three.js from public CDNs at runtime, so a network connection is needed for those external assets.

## What’s in the game

- A story campaign across Ashroot Reach, the Drowned Archive, the Ember Court, and the Crown of Roots.
- Character creation with nine ancestries, eighteen origins, starting gifts, eight attributes, and distinct equipment and spell loadouts.
- Turn-based encounters built around attacks, guarding, dodging, casting, stamina/focus management, enemy telegraphs, status effects, and weapon arts.
- Equipment, upgrades, crafting, gathering, consumables, companions, oaths, quests, hunts, expeditions, dungeons, a tower, arena duels, guilds, and a local market/auction simulation.
- Classic and D20 combat rules, three difficulty settings, multiple save slots, options, and localized interface/dialogue.
- Keyboard combat shortcuts, optional spoken narration, music, and sound effects.

See the [Game Design Document](docs/GDD.md) for the design and implemented scope, and the [project guide](docs/ARCHITECTURE.md) for the code map.

## Controls

Combat supports on-screen controls and keyboard shortcuts when keyboard hints are enabled:

| Key | Action |
| --- | --- |
| `1` | Light attack |
| `2` | Heavy attack |
| `3` | Guard |
| `4` | Dodge |
| `5` | Cast |
| `6` | Heal flask |
| `7` | Focus flask |
| `8` | Recover |
| `9` | Weapon art |
| `Q` / `E` | Use field-bag slot 1 / 2 |

## Saves and privacy

The game stores settings and up to five character slots in IndexedDB in the current browser profile. Saves are local to the browser and site origin; clearing site data, using another browser/device, or a private browsing session may make them unavailable. There is no account-based backup or cloud synchronization.

## Repository map

```text
app/                         Next.js host page and layout
public/yggdrasil/index.html   Game document and entry point
public/yggdrasil/bridge.js    Browser persistence bridge
public/yggdrasil/src/         Game systems, content, UI, and presentation
public/yggdrasil/assets/      Game art, audio, and 3D models
public/yggdrasil/vendor/      Bundled runtime support
```

## Project documents

- [Game Design Document](docs/GDD.md) — premise, player experience, systems, and implemented scope.
- [Architecture](docs/ARCHITECTURE.md) — runtime structure, module ownership, persistence, and development notes.
- [Narrative Guide](docs/NARRATIVE.md) — setting, story spine, characters, themes, and writing guardrails.
- [Roadmap](docs/ROADMAP.md) — proposed directions, clearly distinguished from shipped features.
- [Contributing](docs/CONTRIBUTING.md) — focused workflow for changes and content contributions.

## Project status

The repository describes a playable, evolving game prototype. Feature lists in the documents are based on the current source and UI; balancing, completeness, and compatibility may change. The roadmap is a proposal, not a release commitment.
