# Roadmap (Proposal)

This document records possible development priorities, not promised features or a release schedule. The repository does not currently expose a public issue tracker or milestones. Reassess proposals against playtesting, scope, and save compatibility before committing to them.

## Current baseline

The game already contains a four-region campaign, character creation, turn-based combat, progression and equipment, quests, exploration, multiple optional activities, local browser saves, and presentation settings. See [README](../README.md) and [GDD](GDD.md) for the implemented baseline.

## Proposed priorities

### 1. Reliability and onboarding

- Test new-game, continue, save-slot creation, slot switching, autosave, and malformed/older save restoration.
- Clarify first-time controls and the relationship between keyboard shortcuts and visible combat actions.
- Validate audio, narration fallback, and touch interactions across supported browsers.
- Add repeatable automated tests for state restoration and core combat rules where practical.

### 2. Campaign clarity and balance

- Play through all campaign branches and ending paths, recording progression blockers and confusing objectives.
- Review encounter pacing, difficulty scaling, resource recovery, boss telegraphs, and reward curves.
- Check that optional quests and activities communicate prerequisites and rewards consistently.
- Audit long text, UI overflow, and localization completeness on mobile.

### 3. Systems coherence

- Audit item/gear/recipe references and balance at progression breakpoints.
- Review local guild, market, auction, storage, and activity economies for understandable rules and edge cases.
- Make system status explicit in the UI where simulations could be mistaken for online services.

### 4. Accessibility and presentation

- Exercise larger text, high contrast, keyboard-only navigation, visible focus, reduced-motion expectations, and screen-reader labels.
- Confirm all essential actions are available without audio or 3D assets.
- Check layout and performance on mobile devices and slower connections.

### 5. Optional future exploration

These directions require separate product decisions and should not be interpreted as planned commitments:

- Cloud saves or accounts would introduce authentication, server persistence, privacy, and migration requirements.
- Multiplayer or shared trading would require authoritative server rules, moderation, abuse prevention, and economy design; the current local simulations are not a foundation to expose directly as an online service.
- Additional regions, quests, origins, or endings should expand the existing themes and update the story/continuity documentation.

## Definition of done for a feature

- Its intended player problem and interaction are clear.
- It respects the existing state model and validates restored data.
- It works at a narrow mobile viewport and with the existing accessibility options.
- Text and references are consistent across UI, content catalogues, GDD, and narrative guide.
- Verification results and any known limitations are recorded in the change description.
