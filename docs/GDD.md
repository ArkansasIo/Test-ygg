# Game Design Document

- **Game:** Yggdrasil Chronicles: The Shattered Realms
- **Document status:** Living design reference; implemented features are described as current, while future work is explicitly marked proposed.
- **Genre:** Single-player, browser-based fantasy RPG with turn-based, telegraphed combat and character progression.

## 1. High concept

A traveler whose name has vanished from the records wakes beneath a fractured world tree. The royal court has taken the names of its subjects and bound them into bells. The player follows the remaining roads, confronts the people and creatures guarding those bells, and chooses whether to return the stolen names or preserve the silence.

The player fantasy is **to become a self-defined keeper of the road**: prepare a distinct build, read an enemy’s intent, choose when to defend or commit, and make a consequential choice about memory and power.

## 2. Design pillars

1. **Names belong to the living.** Story, quests, and world details explore identity, consent, memory, and the cost of obedience.
2. **Readable, deliberate encounters.** Enemies telegraph actions; players choose a response from a compact set of tactical actions, managing Health, Focus, Stamina, poise, and status.
3. **Build expression with practical tradeoffs.** Eight attributes, varied origins, equipment, spells, oaths, companions, weapon arts, and upgrades support different approaches.
4. **A road worth returning to.** Safe sites, quests, crafting, exploration, and optional activities provide a rhythm between fights.
5. **A personal journey.** Progress and settings are stored in local browser save slots, with no account requirement.

## 3. Audience and platform

- Intended for players who enjoy dark-fantasy exploration, build experimentation, and tactical RPG combat.
- Delivered as a browser game inside a Next.js-hosted page.
- The interface includes touch-friendly controls and supports keyboard combat shortcuts. Keyboard hints can be toggled.
- Current persistence is browser-local. This is a single-player experience; guilds, the market, and auctions are local game systems, not live services or other-player interactions.

## 4. Player journey and core loop

### Moment-to-moment loop

1. Read the encounter’s intent and current character resources.
2. Choose an action: light/heavy attack, guard, dodge, cast, heal, restore Focus, recover, weapon art, or use a prepared field item.
3. Resolve the exchange, observe combat feedback, and adapt to the next telegraph.
4. Collect Ash, materials, equipment, quest progress, and other rewards.

### Campaign loop

1. Prepare at a safe site: allocate progression, choose equipment/spells, craft or trade, set supplies, and review quests.
2. Scout paths, search a zone, undertake activities, or challenge a boss.
3. Return with rewards and new story information; unlock routes and optional systems.
4. Continue through the campaign and choose an ending after the final confrontation.

## 5. Story and world

Yggdrasil once held every name spoken beneath its branches. The court began taking names; when the tree split, stolen names became bells. The protagonist’s name is absent from every book and cannot be called back by the crown.

The main route moves through four regions:

| Region | Identity | Campaign beat |
| --- | --- | --- |
| Ashroot Reach | Ancient rootwood, the First Lantern, and the Thorn Gate | Meet Keeper Rook and defeat the Hollow Bellkeeper. |
| The Drowned Archive | Flooded reading rooms and marsh roads | Uncover the archivists’ part in the flood and confront the Hollow Ferryman. |
| The Ember Court | Ash dunes, foundries, and cooling halls | Learn why the Cinder Regent burned the royal writs and claim the Cinder Bell. |
| Crown of Roots | Exposed canopy beneath an eclipse | Face the Unwritten King and determine what happens to the bells. |

The campaign currently contains a prologue, twelve main acts, side quests, regional NPCs, journal/story passages, and two ending choices: **Return the Names** and **Keep the Silence**.

## 6. Character creation and progression

- **Ancestries:** Nine options with attribute adjustments and short lore.
- **Origins:** Eighteen starting archetypes with different attributes, weapons, spells, oaths, and sometimes supplies or shields.
- **Gifts:** Choose a starting gift or empty hands.
- **Attributes:** Vigor, Mind, Endurance, Strength, Dexterity, Intelligence, Faith, and Arcane.
- **Progression:** Spend Ash to level, raise ranks, unlock advanced options, and pursue mastery/specialization. The source defines a level cap of 720 and rank cap of 99; these are system limits, not a claim that every progression path has bespoke content.
- **Builds:** Equip weapons, offhands, armor, charms, rings, artifacts, and relics; learn spells and weapon arts; choose an oath and recruit companions. Gear requirements, load, defense, and set bonuses shape tradeoffs.

## 7. Combat design

Combat is turn-based. Enemy behavior is presented as intent before the player commits. Current intent families include quick attacks, sweeps, heavy wind-ups, tracking thrusts, blight attacks, and recovery openings. The player can answer through offense, guard, dodge, resource recovery, healing, spells, weapon arts, or prepared field supplies.

- **Resources:** Health, Focus, and Stamina. Actions and equipment create opportunity costs.
- **Poise and status:** Stagger pressure and effects such as Bleed and Blight add tactical variation.
- **Damage themes:** Steel, flame, radiance, and gloom interact with enemy weaknesses/resistances where defined.
- **Modes:** Classic combat and D20 combat are selectable rulesets. Story, Normal, and Hard difficulty options adjust challenge.
- **Bosses:** Major opponents use authored patterns/phases and grant progression rewards.

Exact formulas are code-defined and may change; consult `public/yggdrasil/src/rpg.js`, `rules.js`, and `rpg-content.js` when implementing balance changes.

## 8. Exploration and supporting systems

Implemented systems represented in the game include quests and journal, region scouting and changing local conditions, hunts, contracts, dungeons/raids/expeditions, the Rootspire tower, arena duels, bestiary, crafting and professions, weapon reinforcement and customization, guild standing/ranks, vault/storage, local market and auction activities, titles/honors, and update notes. They are supporting activities around the campaign loop and are not online multiplayer services.

## 9. Presentation and accessibility

- A title screen, studio intro, character creator, narrated prologue, dashboard, and modal/detail views form the primary flow.
- The visual language uses rootwood, lantern light, drowned architecture, ash, and the eclipse as recurring motifs.
- Browser device voices can narrate supported passages; narration can be disabled. Audio options include music, effects, and volume controls.
- The UI includes configurable language, larger text, high-contrast mode, keyboard hints, and speed/settings controls where supported.
- Controls are available through visible interface buttons; keyboard shortcuts supplement them.

## 10. Saves and technical boundaries

The game stores character snapshots and settings in IndexedDB through `public/yggdrasil/bridge.js`. The UI offers five character slots. Saves are tied to the browser profile and site origin; there is no server-side account, cross-device sync, or cloud recovery. Treat local data as user-controlled and potentially clearable.

## 11. Current scope and non-goals

**Current scope:** A playable local-browser RPG with a four-region authored campaign, turn-based encounters, progression, and a broad set of optional local systems.

**Not currently represented as shipped features:** Online multiplayer, shared player trading, account login, server-side persistence, cross-device saves, live-service events, or a guaranteed full-length commercial release. Do not describe simulated local systems as network-connected services.

## 12. Success criteria for future changes

A change should preserve campaign state validity and restore behavior, remain usable on narrow touch screens, make combat feedback understandable, and fit the story’s theme and tone. New systems should clarify how they serve the main loop and how their data is saved. See [Roadmap](ROADMAP.md) for proposed priorities, not commitments.
