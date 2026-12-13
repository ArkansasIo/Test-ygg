export const stats = {
  vigor: ['Vigor', 'Maximum Health'],
  mind: ['Mind', 'Maximum Focus'],
  endurance: ['Endurance', 'Stamina and equip load'],
  strength: ['Strength', 'Heavy weapon scaling'],
  dexterity: ['Dexterity', 'Finesse weapon scaling'],
  intelligence: ['Intelligence', 'Sorcery and catalyst scaling'],
  faith: ['Faith', 'Radiance and incantation scaling'],
  arcane: ['Arcane', 'Status buildup, bonus Ash, and item discovery'],
};

export const slots = {
  weapon: 'Main hand', offhand: 'Off hand', head: 'Head', chest: 'Chest',
  hands: 'Gloves', legs: 'Pants', feet: 'Boots', charm: 'Amulet', ring1: 'Ring 1', ring2: 'Ring 2',
  artifact: 'Artifact', relic: 'Relic',
};

export const sets = {
  pilgrim: { name: 'Lantern Pilgrim', pair: 'Focus +8', full: 'Spells deal 20% more damage.' },
  reed: { name: 'Reedbound Watch', pair: 'Stamina +8', full: 'Guard blocks 12% more damage.' },
  cinder: { name: 'Cinder Vow', pair: 'Health +16', full: 'Heavy attacks deal 20% more damage.' },
};

function armors(set, names, protection, weight, poise) {
  return Object.fromEntries(['head', 'chest', 'hands', 'legs'].map((slot, index) => [
    set + '-' + slot, { name: names[index], slot, set, armor: protection[index], weight: weight[index], poise: poise[index] },
  ]));
}

export const gear = {
  'lantern-staff': { name: 'Lantern Staff', slot: 'weapon', kind: 'Catalyst', damage: 13, stamina: 7, weight: 3, scale: 'intelligence', element: 'gloom', art: 'Lamplight adds no weight to a promise.' },
  'ash-sword': { name: 'Ashiron Sword', slot: 'weapon', kind: 'Straight sword', damage: 17, stamina: 8, weight: 4, scale: 'strength', element: 'steel', art: 'A service blade from the last royal road.' },
  'thorn-knife': { name: 'Thorn Knife', slot: 'weapon', kind: 'Dagger', damage: 12, stamina: 5, weight: 2, scale: 'dexterity', element: 'steel', bleed: 23 },
  'votive-mace': { name: 'Votive Mace', slot: 'weapon', kind: 'Hammer', damage: 16, stamina: 9, weight: 5, scale: 'faith', element: 'flame' },
  'grave-maul': { name: 'Grave Maul', slot: 'weapon', kind: 'Great hammer', damage: 25, stamina: 13, weight: 11, scale: 'strength', element: 'steel' },
  'scout-sabre': { name: 'Wayfaring Sabre', slot: 'weapon', kind: 'Curved sword', damage: 15, stamina: 6, weight: 3, scale: 'dexterity', element: 'steel' },
  'bell-hook': { name: 'Bell Ringer’s Hook', slot: 'weapon', kind: 'Hook blade', damage: 13, stamina: 7, weight: 4, scale: 'arcane', element: 'gloom', bleed: 14 },
  'branch-club': { name: 'Rootwood Club', slot: 'weapon', kind: 'Club', damage: 14, stamina: 7, weight: 4, scale: 'strength', element: 'steel' },
  'charcoal-hammer': { name: 'Charcoal Hammer', slot: 'weapon', kind: 'Hammer', damage: 19, stamina: 10, weight: 7, scale: 'strength', element: 'flame' },
  veilblade: { name: 'Veilsteel Blade', slot: 'weapon', kind: 'Spellblade', damage: 15, stamina: 7, weight: 4, scale: 'intelligence', element: 'gloom' },
  'reed-rapier': { name: 'Reedglass Rapier', slot: 'weapon', kind: 'Thrusting sword', damage: 21, stamina: 8, weight: 4, scale: 'dexterity', requirement: 12, element: 'steel', bleed: 18, art: 'The Watch learned to fight without breaking the water.' },
  'ferryman-spear': { name: 'Ferryman’s Hook', slot: 'weapon', kind: 'Spear', damage: 25, stamina: 10, weight: 7, scale: 'dexterity', requirement: 14, element: 'gloom', bleed: 12 },
  'cinder-cleaver': { name: 'Cinder Cleaver', slot: 'weapon', kind: 'Greataxe', damage: 36, stamina: 14, weight: 13, scale: 'strength', requirement: 16, element: 'flame' },
  'vowblade': { name: 'Vowkeeper Blade', slot: 'weapon', kind: 'Curved sword', damage: 25, stamina: 10, weight: 7, scale: 'faith', requirement: 13, element: 'radiance' },
  'crown-scythe': { name: 'Crownless Scythe', slot: 'weapon', kind: 'Reaper', damage: 43, stamina: 13, weight: 11, scale: 'arcane', requirement: 18, element: 'gloom', bleed: 24 },
  'wood-shield': { name: 'Lantern Buckler', slot: 'offhand', kind: 'Small shield', block: 0.59, weight: 3 },
  'reed-shield': { name: 'Reedbound Kite Shield', slot: 'offhand', kind: 'Medium shield', block: 0.69, weight: 6 },
  'cinder-shield': { name: 'Cinder Door', slot: 'offhand', kind: 'Greatshield', block: 0.79, weight: 12, scale: 'strength', requirement: 16 },
  'wayfarer-charm': { name: 'Rook’s Waystone', slot: 'charm', kind: 'Talisman', weight: 1, ash: 0.15, art: 'Its warmth follows the road home. +15% Ash from combat.' },
  'root-ring': { name: 'Rootglass Ring', slot: 'ring', kind: 'Ring', weight: 1, recovery: 4, art: '+4 Stamina recovery each combat turn.' },
  'ash-band': { name: 'Ashkeeper Band', slot: 'ring', kind: 'Ring', weight: 0, ash: 0.08, art: '+8% Ash from combat.' },
  'tide-ring': { name: 'Tideglass Loop', slot: 'ring', kind: 'Ring', weight: 0, focus: 6, art: '+6 maximum Focus.' },
  'cinder-ring': { name: 'Seal of Cooling Iron', slot: 'ring', kind: 'Ring', weight: 0, guard: 0.03, art: '+3% damage blocked while guarding.' },
  'root-prism': { name: 'Rootglass Prism', slot: 'artifact', kind: 'Artifact', weight: 0, focus: 9, art: '+9 maximum Focus.' },
  'ember-idol': { name: 'Hearthfire Idol', slot: 'artifact', kind: 'Artifact', weight: 1, health: 14, art: '+14 maximum Health.' },
  'gilded-bough': { name: 'Gilded Bough', slot: 'artifact', kind: 'Artifact', weight: 0, ash: 0.12, art: '+12% Ash from combat.' },
  'first-clapper': { name: 'Clapper of the First Bell', slot: 'relic', kind: 'Relic', weight: 1, recovery: 3, art: '+3 Stamina recovery per combat turn.' },
  'tide-seal': { name: 'Drowned Seal', slot: 'relic', kind: 'Relic', weight: 0, guard: 0.05, art: '+5% damage blocked while guarding.' },
  'hollow-signature': { name: 'The Hollow Signature', slot: 'relic', kind: 'Relic', weight: 0, stamina: 12, art: '+12 maximum Stamina.' },
  'ward-sigil': { name: 'Warding Sigil', slot: 'artifact', kind: 'Artifact', weight: 0, guard: 0.04, art: '+4% damage blocked while guarding.' },
  'lantern-dynamo': { name: 'Lantern Dynamo', slot: 'relic', kind: 'Relic', weight: 1, focus: 5, recovery: 2, art: '+5 maximum Focus and +2 Stamina recovery.' },
  'oath-script': { name: 'Scribe’s Oath', slot: 'relic', kind: 'Relic', weight: 0, ash: 0.10, art: '+10% Ash from combat.' },
  'hide-boots': { name: 'Briarhide Boots', slot: 'feet', kind: 'Footwear', armor: 4, weight: 2, poise: 2, art: 'Hard-wearing leather boots.' },
  'moonthread-cloak': { name: 'Moonthread Cloak', slot: 'chest', kind: 'Cloth', armor: 5, weight: 2, poise: 1, focus: 3, art: '+3 maximum Focus.' },
  'pilgrim-boots': { name: 'Pilgrim Boots', slot: 'feet', kind: 'Footwear', armor: 1, weight: 1, poise: 1 },
  'reed-boots': { name: 'Marshrunner Boots', slot: 'feet', kind: 'Footwear', armor: 3, weight: 2, poise: 2 },
  'cinder-boots': { name: 'Forgekeeper Boots', slot: 'feet', kind: 'Footwear', armor: 6, weight: 5, poise: 4 },
  ...armors('pilgrim', ['Pilgrim Hood', 'Pilgrim Mantle', 'Pilgrim Wraps', 'Pilgrim Leggings'], [1, 3, 1, 2], [1, 3, 1, 2], [1, 2, 1, 1]),
  ...armors('reed', ['Reedbound Helm', 'Reedbound Coat', 'Reedbound Grips', 'Reedbound Greaves'], [3, 6, 2, 4], [3, 6, 2, 4], [2, 5, 2, 3]),
  ...armors('cinder', ['Cinder Vow Crown', 'Cinder Vow Plate', 'Cinder Vow Gauntlets', 'Cinder Vow Sabatons'], [4, 9, 3, 6], [5, 9, 3, 6], [4, 8, 3, 5]),
};

export const spells = {
  spark: { name: 'Lantern Spark', cost: 8, damage: 25, scale: 'intelligence', element: 'radiance', description: 'A single bright bolt.' },
  veil: { name: 'Veil Arc', cost: 11, damage: 30, scale: 'intelligence', element: 'gloom', description: 'A wide cut of condensed dusk.' },
  'ember-prayer': { name: 'Ember Prayer', cost: 10, damage: 24, scale: 'faith', element: 'flame', description: 'A hand-cast flame drawn from the first hearth.' },
  'dawn-sigil': { name: 'Dawn Sigil', cost: 10, damage: 26, scale: 'faith', element: 'radiance', description: 'A mark of sunlight that breaks on the target.' },
  braise: { name: 'Braise of Oaths', cost: 15, damage: 38, scale: 'faith', requirement: 13, element: 'flame', description: 'Kindles a promise into flame.' },
  names: { name: 'Litany of Names', cost: 18, damage: 52, scale: 'faith', requirement: 18, element: 'radiance', description: 'Calls the remembered dead into light.' },
};

export const weaponArts = {
  edge: { name: 'Measured Riposte', cost: 7, power: 1.55, poise: 18, detail: 'A focused strike that pressures enemy poise.' },
  reach: { name: 'Rootsplitter', cost: 11, power: 1.42, poise: 34, detail: 'A crushing blow that builds extra stagger.' },
  blood: { name: 'Crimson Feint', cost: 9, power: 1.24, poise: 14, bleed: 38, detail: 'A cut that builds additional Hemorrhage.' },
  ember: { name: 'Ember Flare', cost: 10, power: 1.62, poise: 15, element: 'flame', detail: 'A burst of flame shaped by the weapon.' },
  dusk: { name: 'Lantern Reprisal', cost: 9, power: 1.65, poise: 21, element: 'radiance', detail: 'A flash of radiance from a gloom weapon.' },
};

export const items = {
  leaf: { name: 'Emberleaf', type: 'Material', description: 'Harvested in root country. Used in salves and hearthstones.' },
  crystal: { name: 'Rootglass', type: 'Material', description: 'Clear shards from the drowned stacks. Used in focus draughts and hearthstones.' },
  iron: { name: 'Ashiron Sliver', type: 'Material', description: 'Reinforces common weapons through +12.' },
  core: { name: 'Veinheart Ore', type: 'Material', description: 'Reinforces weapons from +13 through +25.' },
  salve: { name: 'Sunleaf Salve', type: 'Consumable', description: 'Restores 35% maximum Health.' },
  draught: { name: 'Clearwater Draught', type: 'Consumable', description: 'Restores 45% Focus.' },
  stone: { name: 'Hearthstone', type: 'Consumable', description: 'Restores 30% Health and Focus. Rook trades for the first one you make.' },
  vow: { name: 'The Unspoken Vow', type: 'Key item', description: 'A wax tablet bearing the first freely given name.' },
  hide: { name: 'Briarhide', type: 'Material', description: 'Cured hide for leatherworking.' },
  fiber: { name: 'Moonthread Fiber', type: 'Material', description: 'Tough roots spun for tailoring and bandages.' },
  fish: { name: 'Lanternfish', type: 'Material', description: 'A translucent fish used in trail stew.' },
  fossil: { name: 'Relic Fragment', type: 'Material', description: 'Recovered from regional ruins. Used in warding and inscription.' },
  stew: { name: 'Lanternfish Stew', type: 'Consumable', description: 'Restores 40% Health and 20% Focus.' },
  bandage: { name: 'Moonthread Bandage', type: 'Consumable', description: 'Restores 20% Health.' },
  garnet: { name: 'Ember Garnet', type: 'Gem', description: 'A weapon gem that adds 3 damage.' },
  rootgem: { name: 'Rootglass Gem', type: 'Gem', description: 'A weapon gem that grants 5 additional Focus.' },
  'watch-rune': { name: 'Rune of the Watch', type: 'Rune', description: 'An inscription that increases blocked damage by 4%.' },
  'gale-rune': { name: 'Rune of Gale', type: 'Rune', description: 'An inscription that restores 2 more Stamina each turn.' },
};

export const recipes = {
  stone: { cost: { leaf: 2, crystal: 1 }, makes: 'stone' },
  salve: { cost: { leaf: 2 }, makes: 'salve' },
  draught: { cost: { crystal: 2 }, makes: 'draught' },
  'vowblade': { cost: { iron: 4, core: 1 }, gear: 'vowblade' },
  'root-prism': { cost: { crystal: 5, iron: 2 }, gear: 'root-prism' },
  'ember-idol': { cost: { leaf: 4, iron: 3, core: 1 }, gear: 'ember-idol' },
  'gilded-bough': { cost: { crystal: 4, core: 3 }, gear: 'gilded-bough' },
  'ward-sigil': { cost: { fossil: 3, crystal: 2 }, gear: 'ward-sigil' },
  'lantern-dynamo': { cost: { iron: 4, crystal: 3 }, gear: 'lantern-dynamo' },
  'oath-script': { cost: { fossil: 2, fiber: 2 }, gear: 'oath-script' },
  'hide-boots': { cost: { hide: 3, fiber: 1 }, gear: 'hide-boots' },
  'moonthread-cloak': { cost: { fiber: 5, crystal: 1 }, gear: 'moonthread-cloak' },
  'trail-stew': { cost: { fish: 2, leaf: 1 }, makes: 'stew' },
  'field-bandage': { cost: { fiber: 2 }, makes: 'bandage' },
  garnet: { cost: { crystal: 2, core: 1 }, makes: 'garnet' },
  rootgem: { cost: { crystal: 4 }, makes: 'rootgem' },
  'watch-rune': { cost: { fossil: 2, iron: 1 }, makes: 'watch-rune' },
  'gale-rune': { cost: { fossil: 1, fiber: 2 }, makes: 'gale-rune' },
};

export const bossRelics = { bellkeeper: 'first-clapper', ferryman: 'tide-seal', king: 'hollow-signature' };

const roots = 'Ashroot Reach';
const archive = 'The Drowned Archive';
const court = 'The Ember Court';
const crown = 'Crown of Roots';

export const zones = {
  ashroot: {
    name: roots, biome: 'Ancient rootwood', site: 'First Lantern', image: 'ashroot',
    hook: 'Recover the first bell from the oathbound keeper.',
    detail: 'Walk raised roots through a forest that grew inward after the Shattering. Warm amber lamps mark the last waystations. Rotten hollows give way to a gate older than the crown.',
    hazards: 'Thorn snare · alternating heavy sweeps and slow openings',
    terrain: 'Rootwood · lantern causeway · thorn gate', search: 'Search the causeway',
    lore: 'Yggdrasil once held every name freely spoken beneath its branches. The court began taking names instead. On the night the tree split, every stolen name became a bell with nobody left to ring it.',
    npc: 'Keeper Rook', quote: 'You woke with no name. Good. It means the crown can’t call you back.',
    enemy: 'bramble', boss: 'bellkeeper', find: 'leaf', prerequisites: [],
  },
  archive: {
    name: archive, biome: 'Flooded archive and marsh', site: 'Silt Stair', image: 'archive',
    hook: 'Raise the Tide Bell and learn who sank the archive.',
    detail: 'The drowned city opens into a salt marsh full of wandering lamps. Follow the raised shelves through flooded reading rooms. What sounds like oars beneath the floor is the archive breathing.',
    hazards: 'Blight buildup · gloom resistant enemies', terrain: 'Mudflats · flooded stacks · silt quay',
    search: 'Search the drowned stacks',
    lore: 'The archivists opened the floodgates themselves. The court could steal a living name, but ink soaked in brine forgot which letters belonged to whom.',
    npc: 'Ilex of the Reeds', quote: 'If you hear a loved one asking for a ride, look at the water. A real voice breaks its surface.',
    enemy: 'silt', boss: 'ferryman', find: 'crystal', prerequisites: ['bellkeeper'],
  },
  ember: {
    name: court, biome: 'Volcanic badlands and citadel', site: 'Cooling Hearth', image: 'ember',
    hook: 'Take the Cinder Bell from the regent who turned on the court.',
    detail: 'Ash dunes gather at the low walls of the royal foundry. The streets climb from cooled lava to a throne hall where vent chimneys serve as organ pipes.',
    hazards: 'Heat drains Stamina on hammer turns · flame resistant enemies',
    terrain: 'Ash dunes · slag bridges · basalt throne hall', search: 'Search the slag bridges',
    lore: 'The regent burned the royal writs that legalized the ownership of names. To keep the fire alive, she had to read her own name into it last.',
    npc: 'Brann the Retainer', quote: 'The first time the regent saved my life I thanked her. The second time I asked what she was trying to pay off.',
    enemy: 'slag', boss: 'regent', find: 'iron', prerequisites: ['bellkeeper'],
  },
  crown: {
    name: crown, biome: 'Exposed canopy and eclipse', site: 'Last Root', image: 'crown',
    hook: 'Confront the Unwritten King and decide who inherits the bells.',
    detail: 'The outer roots hang over a lightless sea. There is no road past the last signpost. The exposed canopy carries the throne above the horizon.',
    hazards: 'Eclipse · blight, tracking strikes, and phase changes',
    terrain: 'Suspended roots · eclipse gallery · throne hollow', search: 'Search the eclipse gallery',
    lore: 'The Unwritten King removed his own name so that his rule could never end. A body with no ending still needs someone to remember its beginning.',
    npc: 'The Last Scribe', quote: 'You can return their names or bury them. Whichever you choose, the living will have to learn what to do with the silence.',
    enemy: 'crownshade', boss: 'king', find: 'core', prerequisites: ['ferryman', 'regent'],
  },
};

export const foes = {
  bramble: { name: 'Bramble Hound', zone: 'ashroot', hp: 59, attack: 11, poise: 24, ash: 115, weakness: 'flame', patterns: ['quick', 'sweep', 'open'], loot: { leaf: 2, iron: 1 } },
  bellkeeper: { name: 'Hollow Bellkeeper', zone: 'ashroot', boss: true, hp: 121, attack: 17, poise: 40, ash: 360, weakness: 'radiance', patterns: ['heavy', 'open', 'quick', 'sweep'], phase: ['heavy', 'quick', 'sweep', 'open'], loot: { iron: 3 }, gear: ['reed-rapier', 'reed-head', 'reed-chest', 'ash-band'] },
  silt: { name: 'Drowned Indexer', zone: 'archive', hp: 147, attack: 20, poise: 32, ash: 370, weakness: 'flame', resist: 'gloom', patterns: ['blight', 'quick', 'open'], loot: { crystal: 2, iron: 2 }, gear: ['reed-hands'] },
  ferryman: { name: 'The Hollow Ferryman', zone: 'archive', boss: true, hp: 264, attack: 25, poise: 46, ash: 870, weakness: 'flame', resist: 'gloom', patterns: ['sweep', 'blight', 'open', 'heavy'], phase: ['track', 'blight', 'heavy', 'open'], loot: { crystal: 4, core: 1 }, gear: ['ferryman-spear', 'reed-legs', 'reed-shield', 'reed-boots', 'tide-ring'], spell: 'veil' },
  slag: { name: 'Slagbound Artisan', zone: 'ember', hp: 152, attack: 22, poise: 37, ash: 390, weakness: 'gloom', resist: 'flame', patterns: ['heavy', 'open', 'quick'], loot: { iron: 3, leaf: 1 }, gear: ['cinder-hands'] },
  regent: { name: 'The Cinder Regent', zone: 'ember', boss: true, hp: 290, attack: 27, poise: 52, ash: 920, weakness: 'gloom', resist: 'flame', patterns: ['heavy', 'sweep', 'open', 'quick'], phase: ['heavy', 'track', 'quick', 'open'], loot: { iron: 5, core: 1 }, gear: ['cinder-cleaver', 'cinder-head', 'cinder-chest', 'cinder-legs', 'cinder-shield', 'cinder-boots', 'cinder-ring'], spell: 'braise' },
  crownshade: { name: 'Crownshade', zone: 'crown', hp: 235, attack: 28, poise: 38, ash: 650, weakness: 'radiance', patterns: ['track', 'blight', 'open'], loot: { core: 2, crystal: 2 } },
  king: { name: 'The Unwritten King', zone: 'crown', boss: true, hp: 440, attack: 34, poise: 64, ash: 1700, weakness: 'radiance', resist: 'gloom', patterns: ['track', 'sweep', 'open', 'heavy'], phase: ['blight', 'heavy', 'track', 'open'], loot: { core: 4, vow: 1 }, gear: ['crown-scythe', 'root-ring'], spell: 'names' },
};

export const intents = {
  quick: { name: 'Quick jab', detail: 'Guard or strike first.', damage: 0.8 },
  sweep: { name: 'Sweeping arc', detail: 'Dodge the wide attack.', damage: 1.05 },
  heavy: { name: 'Heavy wind-up', detail: 'Dodge, or break its poise.', damage: 1.55 },
  track: { name: 'Tracking thrust', detail: 'Guard. It follows a dodge.', damage: 1.15 },
  blight: { name: 'Blight breath', detail: 'Dodge to avoid blight buildup.', damage: 0.75 },
  open: { name: 'Recovering', detail: 'An opening for a heavy hit or flask.', damage: 0 },
};

export const companions = {
  rook: { name: 'Rook', detail: 'Heals for 10% of maximum Health every third turn.', zone: 'ashroot' },
  ilex: { name: 'Ilex', detail: 'Fires a piercing arrow every third turn.', zone: 'archive' },
  brann: { name: 'Brann', detail: 'Reduces incoming damage by 12%.', zone: 'ember' },
};

export const oaths = {
  wanderer: { name: 'Wayfarer', detail: 'Dodge costs 3 less Stamina.' },
  sentinel: { name: 'Sentinel', detail: 'Guard blocks an additional 8% damage.' },
  mystic: { name: 'Lumen Scholar', detail: 'Arcane attacks cost 2 less Focus.' },
};

export const endings = {
  return: { name: 'Return the Names', text: 'You ring the bells in reverse order. In flooded rooms and under cooling ash, people begin answering to names they have never heard. Yggdrasil grows outwards again.' },
  silence: { name: 'Keep the Silence', text: 'You lower the bells into the root hollow. The old names go with them. When the lanterns come back on, the survivors take turns naming each other.' },
};
