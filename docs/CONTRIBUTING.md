# Contributing

Thanks for helping improve Yggdrasil Chronicles. Keep changes focused, preserve existing player saves where possible, and make clear whether a feature is implemented or only proposed.

## Local setup

Requirements: Node.js and pnpm.

```bash
pnpm install
pnpm dev
```

The Next.js shell serves the browser game from `public/yggdrasil/index.html`. Runtime Three.js assets are loaded from a CDN, so an internet connection is required for those imports.

## Where to make changes

- Game rules and state transitions: `public/yggdrasil/src/rpg.js` or the owning subsystem module.
- Game content: `public/yggdrasil/src/rpg-content.js`, `character.js`, `chronicle.js`, `adventure.js`, `hunts.js`, or `expeditions.js` as appropriate.
- Views and interaction wiring: `rpg-views.js`, `main.js`, `menu.js`, and `creator.js`.
- Shell and document structure: `app/` and `public/yggdrasil/index.html`.
- Art/audio assets: `public/yggdrasil/assets/`.
- Project documentation: `README.md` and `docs/`.

Keep authored content in its catalogue and game rules in the owning system. Avoid duplicating mechanics in UI rendering code.

## Change checklist

1. Explain the player-facing behavior and keep the change narrowly scoped.
2. Search for all references when changing a catalogue ID, region, action, or save field.
3. Preserve and validate saved-state restoration; consider older versioned saves and invalid IndexedDB values.
4. Check the game at a narrow mobile viewport and a desktop viewport.
5. Exercise the affected player path, including an error/empty state if relevant.
6. Update README/GDD/architecture/narrative documents when the shipped behavior or canon changes. Future ideas belong in the roadmap and must be labeled as proposals.
7. Report checks actually performed; the root package currently has no test or lint script.

## Content guidelines

Follow the [Narrative Guide](NARRATIVE.md): use concrete world details, preserve player agency, treat names as relational rather than property, and keep moral complexity humane. Verify lore, NPC names, region order, quest objectives, and ending text against the game data before changing documentation.

## Pull requests

Describe the player impact, key files changed, how you verified the behavior, and any save compatibility or known limitations. Include screenshots for meaningful visual changes where useful. Do not claim that local guild/economy systems are online or shared between players.
