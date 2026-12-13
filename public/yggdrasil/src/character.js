export const statKeys = ['vigor', 'mind', 'endurance', 'strength', 'dexterity', 'intelligence', 'faith', 'arcane'];

export const races = {
  aelborn: { name: 'Aelborn', lore: 'Lantern keepers and road-builders from the old human kingdoms.', changes: {}, atlas: 'a', cell: 0 },
  reedkin: { name: 'Reedkin', lore: 'The quiet river folk read currents by the sound of flooded reeds.', changes: { dexterity: 2, vigor: -2 }, atlas: 'a', cell: 1 },
  cinderborn: { name: 'Cinderborn', lore: 'Born beside the foundries. The heat of the first fire endures in their skin.', changes: { strength: 2, mind: -2 }, atlas: 'a', cell: 2 },
  rootkin: { name: 'Rootkin', lore: 'The deep woods remember them as the first keepers of the buried roads.', changes: { vigor: 2, dexterity: -2 }, atlas: 'a', cell: 3 },
  moonveiled: { name: 'Moonveiled', lore: 'The descendants of travelers who slept beneath the still eclipse.', changes: { intelligence: 2, strength: -2 }, atlas: 'b', cell: 0 },
  stonekin: { name: 'Stonekin', lore: 'Deep quarry clans who cut shrine chambers beneath mountains.', changes: { endurance: 2, dexterity: -2 }, atlas: 'b', cell: 1 },
  tideborne: { name: 'Tideborne', lore: 'Island traders who carry drowned names as beads on a cord.', changes: { mind: 2, faith: -2 }, atlas: 'b', cell: 2 },
  stormkin: { name: 'Stormkin', lore: 'Ridge travelers who navigate by thunder between isolated peaks.', changes: { faith: 2, vigor: -2 }, atlas: 'b', cell: 3 },
  umbrakin: { name: 'Umbrakin', lore: 'Keepers of shuttered libraries who can hear a vow in the dark.', changes: { arcane: 2, strength: -2 }, atlas: 'b', cell: 4 },
};

const origins = [
  ['astrologer', 'Lantern Astrologer', 'Intelligence caster. Opens fights with focused radiance.', [10, 12, 9, 7, 8, 13, 7, 7], 'lantern-staff', 'spark', 'mystic'],
  ['vanguard', 'Ash Vanguard', 'Sturdy infantry. Reliable sword and shield from the first road.', [12, 9, 11, 12, 8, 7, 7, 7], 'ash-sword', 'spark', 'sentinel'],
  ['thorn', 'Thorn Strider', 'Dexterity skirmisher. Builds bleed quickly with a short blade.', [9, 9, 10, 7, 15, 8, 7, 8], 'thorn-knife', 'spark', 'wanderer'],
  ['penitent', 'Votive Penitent', 'Faith striker. Carries a fire incantation and a votive mace.', [10, 11, 8, 8, 7, 7, 15, 7], 'votive-mace', 'ember-prayer', 'mystic'],
  ['gravebreaker', 'Gravebreaker', 'Heavy Strength fighter. The maul breaks poise at a high Stamina cost.', [13, 7, 12, 15, 7, 6, 6, 7], 'grave-maul', 'spark', 'sentinel'],
  ['duelist', 'Reed Duelist', 'Quick thrusts and strong Dexterity. Starts with the Reedglass Rapier.', [9, 10, 9, 8, 14, 9, 7, 7], 'reed-rapier', 'spark', 'wanderer'],
  ['knight', 'Oath Knight', 'Guard specialist. Carries a broad kite shield and a service sword.', [11, 8, 12, 10, 8, 6, 11, 7], 'ash-sword', 'spark', 'sentinel', 'reed-shield'],
  ['scout', 'Wayfarer Scout', 'Mobile scout. Low-cost saber strikes leave room for frequent dodges.', [9, 10, 12, 7, 13, 8, 6, 8], 'scout-sabre', 'spark', 'wanderer'],
  ['cantor', 'Grave Cantor', 'Gloom caster. An arcane hook inflicts bleed while Veil Arc spends Focus.', [8, 12, 8, 6, 8, 10, 8, 13], 'bell-hook', 'veil', 'mystic'],
  ['herald', 'Dawn Herald', 'High-Faith caster. Opens with Dawn Sigil and a shield.', [10, 12, 8, 7, 8, 6, 16, 6], 'votive-mace', 'dawn-sigil', 'mystic'],
  ['warden', 'Root Warden', 'High Endurance for shields, heavy load, and longer fights.', [12, 8, 14, 10, 7, 6, 10, 6], 'branch-club', 'spark', 'sentinel', 'reed-shield'],
  ['apothecary', 'Fen Apothecary', 'Arcane scavenger. Starts with salves and materials.', [10, 10, 9, 6, 10, 8, 7, 13], 'thorn-knife', 'spark', 'wanderer', null, { salve: 2, leaf: 2 }],
  ['smith', 'Ember Smith', 'Fire-forged Strength fighter. Starts with additional reinforcement material.', [11, 8, 10, 12, 8, 7, 8, 9], 'charcoal-hammer', 'ember-prayer', 'sentinel', null, { iron: 3 }],
  ['veilblade', 'Veilblade', 'Dexterity and Intelligence hybrid. Switch between cheap cuts and gloom magic.', [9, 10, 8, 7, 12, 15, 6, 6], 'veilblade', 'veil', 'mystic'],
  ['healer', 'Lantern Pilgrim', 'Faith and Focus specialist. Carries field medicine and Dawn Sigil.', [11, 13, 8, 6, 7, 7, 15, 6], 'lantern-staff', 'dawn-sigil', 'mystic', null, { salve: 3 }],
  ['exile', 'Bell Exile', 'Blended Strength and Arcane. Opens with an inexpensive bleed weapon.', [11, 7, 10, 12, 8, 6, 6, 13], 'bell-hook', 'spark', 'wanderer'],
  ['templar', 'Dusk Templar', 'Faith and melee hybrid. Fire prayer for range and a mace for guard breaks.', [11, 8, 9, 11, 7, 6, 14, 7], 'votive-mace', 'ember-prayer', 'sentinel'],
  ['wretch', 'Nameless Wretch', 'An even spread with plain gear. Earn your own specialty.', [10, 9, 9, 9, 9, 9, 9, 9], 'branch-club', 'spark', 'wanderer'],
];

export const classes = Object.fromEntries(origins.map(([id, name, lore, ranks, weapon, spell, oath, shield, supplies]) => [
  id, { name, lore, ranks: Object.fromEntries(statKeys.map((key, i) => [key, ranks[i]])), weapon, spell, oath, shield, supplies: supplies ?? {} },
]));

export const gifts = {
  none: { name: 'Empty Hands', description: 'Start with the class loadout alone.' },
  ember: { name: 'Faded Ember', description: 'Start with 100 additional Ash.', ash: 100 },
  iron: { name: 'Smith’s Token', description: 'Start with 3 additional Ashiron Slivers.', item: 'iron', count: 3 },
  remedy: { name: 'Field Remedy', description: 'Start with 2 Sunleaf Salves.', item: 'salve', count: 2 },
};

export const defaultIdentity = Object.freeze({ name: 'The Unnamed', race: 'aelborn', origin: 'astrologer', gift: 'none' });

export function identityOf(input) {
  const identity = { ...defaultIdentity };
  if (typeof input?.name === 'string') {
    const safe = input.name.trim().replace(/[\u0000-\u001f\u007f]/g, '');
    identity.name = [...safe].slice(0, 24).join('').trim() || identity.name;
  }
  if (Object.hasOwn(races, input?.race)) identity.race = input.race;
  if (Object.hasOwn(classes, input?.origin)) identity.origin = input.origin;
  if (Object.hasOwn(gifts, input?.gift)) identity.gift = input.gift;
  return identity;
}

export function originRanks(identity) {
  const ranks = { ...classes[identity.origin].ranks };
  for (const [key, change] of Object.entries(races[identity.race].changes)) ranks[key] += change;
  return ranks;
}

export function portraitClass(id) {
  const race = races[id];
  return 'portrait-' + race.atlas + race.cell;
}

export const gearArt = {
  'lantern-staff': 0, 'ash-sword': 1, 'thorn-knife': 2, 'votive-mace': 3, 'grave-maul': 4,
  'reed-rapier': 1, 'scout-sabre': 1, 'bell-hook': 2, 'branch-club': 3, 'charcoal-hammer': 4, 'veilblade': 1,
};
