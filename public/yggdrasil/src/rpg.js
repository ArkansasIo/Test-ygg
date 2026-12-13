import { bossRelics, companions, endings, foes, gear, intents, items, oaths, recipes, slots, spells, stats, weaponArts, zones } from './rpg-content.js';
import { classes, gifts, identityOf, originRanks } from './character.js';
import { acts, objectiveMet, quests } from './chronicle.js';
import { earnedHonors, expeditionFoe, expeditions } from './expeditions.js';
import { ASH_LIMIT, cancelAuction, chooseGuild, claimDelivery, claimGuildRank, donateGuild, earnStanding, guildDiscount,
  listHouseOffers, marketRemaining, marketStock, moveVault, postAuction, recordMarketPurchase, restoreEconomy, sendOverflow, settleAuctions, tradeAuction } from './economy.js';
import { backpacks, fieldSupplies, itemRoom, restoreStorage, transferItem } from './inventory.js';
import { rollLoot } from './loot.js';
import { awardMastery, modifyArt, restoreSkillCore, specialize } from './skill-core.js';
import { restoreArena, restoreWorld, rivals, sites } from './adventure.js';
import { hunts } from './hunts.js';
import { MAX_QUALITY, jobRank, masterworkCost, professions, qualityBonuses, recipeProfessions, restoreTrades, sockets, temperCost, tempers, train } from './professions.js';
import { applyEffect, classPaths, pathPerks, restoreEffects, tickEffects } from './status-effects.js';
import { activeTalentCount, learnTalent, restoreTalents, talentPerkAmounts } from './talent-system.js';
import { MAX_WORLD_TIER, capstoneFoe, capstoneLevel, restoreTiers, tierScale } from './world-tiers.js';
import { abilityFor, challenges, die, enemyArmorClass, maxHitDice, modifier, naturalLabel, playerArmorClass,
  proficiency, restoreRules, rollDamage, ruleModes, skillBonus, testD20 } from './rules.js';

export const MAX_LEVEL = 720;
export const MAX_RANK = 99;
export const MAX_UPGRADE = 25;
export const difficulties = { Story: 0.75, Normal: 1, Hard: 1.28 };
export const combatActions = {
  light: ['Light Attack', 'Digit1'], heavy: ['Heavy Attack', 'Digit2'], guard: ['Guard', 'Digit3'],
  dodge: ['Dodge', 'Digit4'], cast: ['Cast', 'Digit5'], heal: ['Heal Flask', 'Digit6'], focus: ['Focus Flask', 'Digit7'], wait: ['Recover', 'Digit8'],
  art: ['Weapon Art', 'Digit9'],
  'pouch-1': ['Field slot 1', 'KeyQ'], 'pouch-2': ['Field slot 2', 'KeyE'],
};
const fieldActions = { 'pouch-1': 0, 'pouch-2': 1 };

const baseRanks = classes.astrologer.ranks;
const startGear = { weapon: 'lantern-staff', offhand: 'wood-shield', head: 'pilgrim-head', chest: 'pilgrim-chest', hands: 'pilgrim-hands', legs: 'pilgrim-legs',
  feet: 'pilgrim-boots', charm: null, ring1: null, ring2: null, artifact: null, relic: null };
const startOwned = [...Object.values(startGear).filter(Boolean), 'ash-sword'];
const legacyRanks = { vigor: 17, mind: 21, endurance: 12, strength: 9, dexterity: 12, intelligence: 24, faith: 7, arcane: 9 };
const goalCount = 3;
const ashLimit = ASH_LIMIT;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const integer = (value, min, max, fallback = min) => Number.isSafeInteger(value) ? clamp(value, min, max) : fallback;
const valid = (catalogue, key) => typeof key === 'string' && Object.hasOwn(catalogue, key);
const entries = (map) => Object.entries(map ?? {});
const allowed = (values, predicate) => Array.isArray(values) ? [...new Set(values.filter(predicate))] : [];
const scaledRank = (n) => n <= 40 ? n : 40 + (n - 40) * 0.45;
const round = Math.round;
const alive = (state) => state.battle && !state.battle.outcome;

export function levelCost(level) {
  return level >= MAX_LEVEL ? 0 : 45 + level * 9 + Math.floor(level * level * 0.18);
}

export function ranksMaxed(state) { return Object.values(state.ranks).every((rank) => rank >= MAX_RANK); }

function contractZone(cleared, index) {
  const open = Object.keys(zones).filter((id) => zones[id].prerequisites.every((foe) => cleared.includes(foe)));
  return open[index % open.length];
}

function makeContract(cleared, index) { return { index, zone: contractZone(cleared, index), count: 0 }; }

function fresh(input) {
  const identity = identityOf(input);
  const origin = classes[identity.origin];
  const gift = gifts[identity.gift];
  const equipment = { ...startGear, weapon: origin.weapon, offhand: origin.shield ?? startGear.offhand };
  const inventory = { leaf: 6, crystal: 3, iron: 2 };
  for (const [id, qty] of entries(origin.supplies)) inventory[id] = (inventory[id] ?? 0) + qty;
  if (gift.item) inventory[gift.item] = (inventory[gift.item] ?? 0) + gift.count;
  return {
    version: 2, identity, level: 1, ash: 140 + (gift.ash ?? 0), ranks: originRanks(identity), ascension: 0, region: 'ashroot',
    owned: [...new Set([...startOwned, equipment.weapon, equipment.offhand])], equipment, upgrades: {}, inventory,
    spells: [...new Set(['spark', origin.spell])], spell: origin.spell, cleared: [], found: [], companion: null, oath: input ? origin.oath : 'wanderer', contract: makeContract([], 0),
    ending: null, rookQuest: false, trial: 0, cache: null, battle: null, vitals: null,
    activity: null, completed: [], towerBest: 0, title: 'initiate', presets: [null, null, null], bestiary: {},
    feats: {}, questClaims: [], trackedQuest: null, journal: [], renown: {}, economy: restoreEconomy(),
    rules: restoreRules(null, Math.floor(Math.random() * 0x100000000), 1),
    storage: restoreStorage(null, Math.floor(Math.random() * 0x100000000)),
    skillCore: {},
    world: restoreWorld(), arena: restoreArena(),
    trades: restoreTrades(null, startOwned), subclass: null, talents: [], tiers: restoreTiers(),
  };
}

function savedItems(input) {
  return Object.fromEntries(entries(input).filter(([id]) => valid(items, id)).map(([id, count]) => [id, integer(count, 0, 9999)]));
}

function restoreBattle(input, region, activity) {
  if (!input || !valid(difficulties, input.difficulty)) return null;
  const id = input.id;
  const trial = (id === 'trial' && region === 'crown') || id === 'capstone';
  const instance = activity?.id === id && expeditions[id]?.zone === region;
  const local = foes[id] ?? hunts[id];
  if (!trial && !instance && !valid(rivals, id) && local?.zone !== region) return null;
  const max = integer(input.max, 1, 4000);
  const outcome = ['victory', 'defeat'].includes(input.outcome) ? input.outcome : null;
  return {
    id, max, hp: integer(input.hp, outcome ? 0 : 1, max, max),
    power: integer(input.power, 1, 250), turn: integer(input.turn, 0, 100000),
    poise: integer(input.poise, 0, 1000), bleed: integer(input.bleed, 0, 100),
    blight: integer(input.blight, 0, 100), difficulty: input.difficulty, mode: valid(ruleModes, input.mode) ? input.mode : 'classic', outcome,
    skinned: Boolean(input.skinned),
    effects: restoreEffects(input.effects), tier: integer(input.tier, 1, MAX_WORLD_TIER, 1),
    log: Array.isArray(input.log) ? input.log.filter((line) => typeof line === 'string').slice(-4).map((line) => line.slice(0, 180)) : [],
    rewards: outcome === 'victory' && input.rewards ? {
      ash: integer(input.rewards.ash, 0, ashLimit),
      renown: integer(input.rewards.renown, 0, 3),
      loot: savedItems(input.rewards.loot),
      bonus: savedItems(input.rewards.bonus),
      mailed: savedItems(input.rewards.mailed),
      mastery: integer(input.rewards.mastery, 0, 3),
      rarity: integer(input.rewards.rarity, 1, MAX_WORLD_TIER, 1),
      gear: allowed(input.rewards.gear, (key) => valid(gear, key)),
    } : null,
  };
}

export function fitsSlot(entry, slot) {
  return entry?.slot === slot || (entry?.slot === 'ring' && (slot === 'ring1' || slot === 'ring2'));
}

function savedEquipment(state, input, fallback) {
  const result = { ...fallback };
  for (const slot of Object.keys(slots)) {
    let id = input?.[slot];
    if (slot === 'ring1' && !id && gear[input?.charm]?.slot === 'ring') id = input.charm;
    if (id === null && slot !== 'weapon') result[slot] = null;
    if (state.owned.includes(id) && fitsSlot(gear[id], slot) && meets(state, gear[id])) result[slot] = id;
  }
  if (result.ring1 === result.ring2) result.ring2 = null;
  return result;
}

function migrate(input, state) {
  const allocations = Array.isArray(input.allocations) ? input.allocations.filter((name) => typeof name === 'string' && Object.hasOwn(stats, name.toLowerCase())).slice(0, 2) : [];
  state.ranks = { ...legacyRanks };
  for (const name of allocations) state.ranks[name.toLowerCase()] += 1;
  state.level = 25 + allocations.length;
  state.ash = 400;
  state.equipment.weapon = input.weapon === 'Short Sword' ? 'ash-sword' : 'lantern-staff';
  state.spells.push('veil');
  state.spell = input.spell === 'Glintstone Arc' ? 'veil' : 'spark';
  const stones = integer(input.stones, 0, 3);
  state.inventory = { ...state.inventory, stone: stones, leaf: 6 - stones * 2, crystal: 3 - stones };
  return state;
}

function restore(input, creation) {
  const state = fresh(input?.version === 2 ? input.identity : creation);
  if (!input || typeof input !== 'object') return state;
  if (input.version !== 2) return Object.keys(input).length ? migrate(input, state) : state;
  state.economy = restoreEconomy(input.economy);
  state.world = restoreWorld(input.world);
  state.arena = restoreArena(input.arena);
  state.tiers = restoreTiers(input.tiers);
  state.level = integer(input.level, 1, MAX_LEVEL, 1);
  if (state.level >= 5 && [0, 1, 2].includes(input.subclass)) state.subclass = input.subclass;
  state.talents = restoreTalents(input.talents, state.level, state.identity.origin);
  state.rules = restoreRules(input.rules, state.rules.seed, state.level);
  state.ash = integer(input.ash, 0, ashLimit, state.ash);
  state.ascension = integer(input.ascension, 0, state.level - 1);
  for (const stat of Object.keys(stats)) state.ranks[stat] = integer(input.ranks?.[stat], 1, MAX_RANK, state.ranks[stat] ?? baseRanks[stat]);
  state.cleared = allowed(input.cleared, (id) => valid(foes, id) && foes[id].boss);
  if (valid(zones, input.region) && zones[input.region].prerequisites.every((id) => state.cleared.includes(id))) state.region = input.region;
  state.owned = [...new Set([...state.owned, ...allowed(input.owned, (id) => valid(gear, id)),
    ...state.cleared.map((id) => bossRelics[id]).filter(Boolean)])];
  state.skillCore = restoreSkillCore(input.skillCore, state.owned.filter((id) => gear[id].slot === 'weapon'));
  state.trades = restoreTrades(input.trades, state.owned);
  state.equipment = savedEquipment(state, input.equipment, state.equipment);
  state.inventory = savedItems(input.inventory);
  state.storage = restoreStorage(input.storage, (state.rules.seed ^ 0xa511e9b3) >>> 0);
  state.storage.gear = state.storage.gear.filter((id) => state.owned.includes(id) && !Object.values(state.equipment).includes(id));
  state.upgrades = Object.fromEntries(entries(input.upgrades).filter(([id]) => state.owned.includes(id) && gear[id].slot === 'weapon').map(([id, grade]) => [id, integer(grade, 0, MAX_UPGRADE)]));
  state.spells = [...new Set([...state.spells, ...allowed(input.spells, (id) => valid(spells, id))])];
  if (state.spells.includes(input.spell) && meets(state, spells[input.spell])) state.spell = input.spell;
  state.found = allowed(input.found, (id) => valid(zones, id));
  state.companion = valid(companions, input.companion) ? input.companion : null;
  state.oath = valid(oaths, input.oath) ? input.oath : 'wanderer';
  state.presets = state.presets.map((_, index) => {
    const saved = Array.isArray(input.presets) ? input.presets[index] : null;
    if (!saved || typeof saved !== 'object' || !saved.equipment) return null;
    return {
      equipment: savedEquipment(state, saved.equipment, state.equipment),
      spell: state.spells.includes(saved.spell) && meets(state, spells[saved.spell]) ? saved.spell : state.spell,
      oath: valid(oaths, saved.oath) ? saved.oath : state.oath,
    };
  });
  for (const id of Object.keys(foes)) {
    const known = input.bestiary?.[id];
    const inferred = state.cleared.includes(id) ? 1 : 0;
    const seen = integer(known?.seen, inferred, 9999, inferred);
    if (seen) state.bestiary[id] = { seen, won: integer(known?.won, inferred, seen, inferred) };
  }
  state.ending = valid(endings, input.ending) && state.cleared.includes('king') ? input.ending : null;
  state.rookQuest = Boolean(input.rookQuest);
  state.trial = integer(input.trial, 0, 9999);
  if (input.cache && valid(zones, input.cache.zone)) state.cache = { zone: input.cache.zone, ash: integer(input.cache.ash, 0, ashLimit) };
  const count = integer(input.contract?.count, 0, goalCount);
  state.contract = makeContract(state.cleared, integer(input.contract?.index, 0, 9999));
  const savedContractZone = input.contract?.zone;
  if (valid(zones, savedContractZone) && zones[savedContractZone].prerequisites.every((id) => state.cleared.includes(id))) {
    state.contract.zone = savedContractZone;
    state.contract.count = count;
  }
  state.completed = allowed(input.completed, (id) => valid(expeditions, id));
  state.towerBest = integer(input.towerBest, 0, expeditions.tower.floors);
  const instance = expeditions[input.activity?.id];
  if (instance && instance.zone === state.region && input.battle?.id === instance.id) {
    state.activity = { id: instance.id, floor: integer(input.activity.floor, 1, instance.floors) };
  }
  state.battle = restoreBattle(input.battle, state.region, state.activity);
  if (!state.battle) state.activity = null;
  if (earnedHonors(state).includes(input.title)) state.title = input.title;
  const feats = ['contract', 'ilex', 'reedSet', 'remedy', 'sale', 'title'];
  state.feats = Object.fromEntries(feats.filter((key) => input.feats?.[key]).map((key) => [key, true]));
  if (Object.values(state.equipment).filter((id) => gear[id]?.set === 'reed').length === 4) state.feats.reedSet = true;
  if (state.companion === 'ilex') state.feats.ilex = true;
  if (state.title !== 'initiate') state.feats.title = true;
  state.questClaims = allowed(input.questClaims, (id) => valid(quests, id));
  if (valid(quests, input.trackedQuest) && !state.questClaims.includes(input.trackedQuest)) state.trackedQuest = input.trackedQuest;
  if (Array.isArray(input.journal)) state.journal = input.journal.filter((line) => typeof line === 'string').slice(-12).map((line) => line.slice(0, 150));
  state.renown = Object.fromEntries(entries(input.renown).filter(([id]) => valid(zones, id)).map(([id, rank]) => [id, integer(rank, 0, 9999)]));
  const max = build(state);
  const sanitizeVitals = (vitals, minimumHealth) => ({
    health: integer(vitals.health, minimumHealth, max.health, max.health),
    focus: integer(vitals.focus, 0, max.focus, max.focus), stamina: integer(vitals.stamina, 0, max.stamina, max.stamina),
    heal: integer(vitals.heal, 0, 3, 3), blue: integer(vitals.blue, 0, 2, 2),
  });
  if (input.vitals) state.vitals = sanitizeVitals(input.vitals, state.battle?.outcome === 'defeat' ? 0 : 1);
  if (valid(rivals, state.battle?.id) && input.arena?.returnVitals) {
    state.arena.returnVitals = sanitizeVitals(input.arena.returnVitals, 1);
  }
  return state;
}

export function meets(state, entry) { return !entry.requirement || state.ranks[entry.scale] >= entry.requirement; }

export function build(state) {
  const equipped = Object.values(state.equipment).filter(Boolean).map((id) => gear[id]);
  const r = state.ranks;
  const counts = {};
  let load = 0;
  let armor = 0;
  let poise = 0;
  for (const part of equipped) {
    load += part.weight;
    armor += part.armor ?? 0;
    poise += part.poise ?? 0;
    if (part.set) counts[part.set] = (counts[part.set] ?? 0) + 1;
  }
  const capacity = round(31 + scaledRank(r.endurance) * 1.6);
  const weight = load <= capacity * 0.32 ? 'Light' : load <= capacity * 0.70 ? 'Medium' : 'Heavy';
  const shield = gear[state.equipment.offhand];
  const perk = (name) => equipped.reduce((total, item) => total + (item[name] ?? 0), 0);
  const forge = state.trades.weapons[state.equipment.weapon];
  const bonuses = qualityBonuses(forge);
  const path = classPaths(state.identity.origin)[state.subclass];
  const talentCount = activeTalentCount(state);
  const pathBonus = (key) => path?.perk === key ? pathPerks[key].amount + talentPerkAmounts[key] * talentCount : 0;
  return {
    health: round(59 + scaledRank(r.vigor) * 6 + (counts.cinder >= 2 ? 16 : 0) + state.ascension + perk('health') + pathBonus('health')),
    focus: round(16 + scaledRank(r.mind) * 3 + (counts.pilgrim >= 2 ? 8 : 0) + perk('focus') + bonuses.focus + pathBonus('focus')),
    stamina: round(30 + scaledRank(r.endurance) * 2 + (counts.reed >= 2 ? 8 : 0) + perk('stamina') + pathBonus('stamina')),
    load, capacity, weight, armor, poise, counts,
    guard: Math.min(0.92, (shield?.block ?? 0.32) + (counts.reed === 4 ? 0.12 : 0) + (state.oath === 'sentinel' ? 0.08 : 0) + perk('guard') + bonuses.guard + pathBonus('guard')),
    recover: (weight === 'Heavy' ? 6 : weight === 'Light' ? 11 : 9) + perk('recovery') + bonuses.recovery + pathBonus('recovery'),
    dodge: (weight === 'Heavy' ? 18 : weight === 'Light' ? 10 : 13) - (state.oath === 'wanderer' ? 3 : 0),
    ashBonus: perk('ash') + Math.max(0, r.arcane - 8) * 0.003,
    weapon: gear[state.equipment.weapon], charm: gear[state.equipment.charm], upgrade: state.upgrades[state.equipment.weapon] ?? 0,
    forge, bonuses, martialDamage: pathBonus('weapon'), spellDamage: pathBonus('spell'),
  };
}

function full(state) {
  const max = build(state);
  state.vitals = { health: max.health, focus: max.focus, stamina: max.stamina, heal: 3, blue: 2 };
}

function adjustVitals(state, before) {
  const after = build(state);
  for (const key of ['health', 'focus', 'stamina']) {
    state.vitals[key] = clamp(state.vitals[key] + after[key] - before[key], key === 'health' ? 1 : 0, after[key]);
  }
}

function addItem(state, id, quantity) {
  const carried = quantity > 0 ? Math.min(quantity, itemRoom(state, id)) : quantity;
  state.inventory[id] = Math.max(0, (state.inventory[id] ?? 0) + carried);
  const excess = quantity - carried;
  if (excess) sendOverflow(state.economy, id, excess);
  return excess;
}
function addAsh(state, quantity) { state.ash = clamp(state.ash + quantity, 0, ashLimit); }
function addGear(state, id) { if (!state.owned.includes(id)) state.owned.push(id); }
function payMaterials(state, cost) { for (const [id, amount] of entries(cost)) addItem(state, id, -amount); }
function log(battle, line) { battle.log = [...battle.log, line].slice(-4); }
function record(state, line) { state.journal = [...state.journal, line].slice(-12); }
export function effectiveness(foe, element) { return foe.weakness === element ? 1.25 : foe.resist === element ? 0.72 : 1; }

export function weaponArt(weapon) {
  if (weapon.bleed) return weaponArts.blood;
  if (weapon.element === 'flame') return weaponArts.ember;
  if (weapon.weight >= 9) return weaponArts.reach;
  if (weapon.element === 'gloom') return weaponArts.dusk;
  return weaponArts.edge;
}

export function activeWeaponArt(state) {
  const id = state.equipment.weapon;
  const art = modifyArt(state, weaponArt(gear[id]));
  art.cost = Math.max(1, art.cost - qualityBonuses(state.trades.weapons[id]).artFocus);
  return art;
}

export function upgradeCost(state) {
  const id = state.equipment.weapon;
  const grade = state.upgrades[id] ?? 0;
  const material = grade < 12 ? 'iron' : 'core';
  return { grade, material, quantity: 1 + Math.floor((grade % 12) / 4), ash: 55 + grade * 28 };
}

export function foeFor(state) {
  if (valid(rivals, state.battle?.id)) return rivals[state.battle.id];
  if (state.battle?.id === 'capstone') return capstoneFoe(state, state.battle.tier);
  if (state.activity && state.activity.id === state.battle?.id) {
    return expeditionFoe(expeditions[state.activity.id], state.activity.floor, state.level);
  }
  if (state.battle?.id !== 'trial') return foes[state.battle?.id] ?? hunts[state.battle?.id];
  return {
    name: 'Echo of the Hollow Crown', zone: 'crown', boss: true, poise: 55,
    patterns: ['sweep', 'heavy', 'open', 'track'], phase: ['blight', 'open', 'heavy', 'quick'],
    weakness: 'radiance', resist: 'gloom', loot: { core: 4, iron: 4 },
  };
}

export function currentIntent(state) {
  const battle = state.battle;
  const foe = foeFor(state);
  if (!foe || battle.outcome) return null;
  const pattern = foe.phase && battle.hp * 2 <= battle.max ? foe.phase : foe.patterns;
  return pattern[battle.turn % pattern.length];
}

export function costs(state) {
  const max = build(state);
  return {
    light: ['stamina', max.weapon.stamina], heavy: ['stamina', max.weapon.stamina + 8],
    guard: ['stamina', 7], dodge: ['stamina', max.dodge],
    cast: ['focus', Math.max(1, spells[state.spell].cost - (state.oath === 'mystic' ? 2 : 0))],
    heal: ['heal', 1], focus: ['blue', 1], wait: ['stamina', 0],
    art: ['focus', activeWeaponArt(state).cost],
  };
}

export function canAct(state, action) {
  if (!alive(state) || !valid(combatActions, action)) return false;
  if (Object.hasOwn(fieldActions, action)) {
    if (valid(rivals, state.battle.id)) return false;
    const id = state.storage.field[fieldActions[action]];
    return Boolean(id && state.inventory[id] && suppliesNeeded(state, id, build(state)));
  }
  const [pool, cost] = costs(state)[action];
  return state.vitals[pool] >= cost;
}

export function bestAction(state) {
  const max = build(state);
  const v = state.vitals;
  const intent = currentIntent(state);
  const foe = foeFor(state);
  if (!foe || !intent) return 'wait';
  const art = activeWeaponArt(state);
  const meleeMatchup = effectiveness(foe, max.weapon.element);
  const spellMatchup = effectiveness(foe, spells[state.spell].element);
  const artMatchup = effectiveness(foe, art.element ?? max.weapon.element);
  const favorableArt = artMatchup > Math.max(spellMatchup, meleeMatchup);
  const favorableSpell = spellMatchup > meleeMatchup && spellMatchup >= artMatchup;
  const dangerous = ['heavy', 'sweep', 'blight'].includes(intent);
  const ordered = [
    v.health <= max.health * 0.43 && (intent === 'open' || v.health <= max.health * 0.32) && 'heal',
    dangerous && 'dodge', intent === 'track' && 'guard',
    intent === 'open' && favorableArt && 'art', intent === 'open' && favorableSpell && 'cast', intent === 'open' && 'heavy', favorableArt && 'art', 'cast', 'art', 'light',
    intent === 'open' && v.focus < max.focus / 2 && 'focus', 'guard', 'heavy', 'focus', 'heal',
  ];
  return ordered.find((id) => canAct(state, id)) ?? 'wait';
}

export function defeatEnemy(state, foe) {
  const battle = state.battle;
  if (battle.outcome) return;
  battle.outcome = 'victory';
  if (valid(rivals, battle.id)) {
    state.arena.wins = Math.min(9999, state.arena.wins + 1);
    state.arena.rating = Math.min(9999, state.arena.rating + foe.points);
    log(battle, `Duel won · +${foe.points} arena rating.`);
    record(state, `Won an arena duel against ${foe.name}.`);
    return;
  }
  const first = battle.id === 'trial' || !state.cleared.includes(battle.id);
  const instance = state.activity && expeditions[state.activity.id];
  const trial = battle.id === 'trial';
  const baseAsh = trial ? levelCost(Math.min(state.level, MAX_LEVEL - 1)) * (4 + Math.min(6, state.trial)) : foe.ash;
  const reward = round(baseAsh * (1 + build(state).ashBonus) * (battle.difficulty === 'Hard' ? 1.2 : 1) * tierScale(battle.tier));
  const renown = foe.boss ? 3 : 1;
  state.renown[state.region] = Math.min(9999, (state.renown[state.region] ?? 0) + renown);
  const bonus = rollLoot(state, foe);
  const loot = { ...foe.loot };
  for (const [id, count] of entries(bonus)) loot[id] = (loot[id] ?? 0) + count;
  const rarity = Math.min(MAX_WORLD_TIER, battle.tier + (foe.boss && Object.keys(bonus).length > 0 ? 1 : 0));
  if (rarity >= 5) {
    for (const id of Object.keys(loot)) if (items[id].type === 'Material') loot[id] += Math.floor((rarity - 3) / 2);
  }
  const mailed = {};
  const mastery = awardMastery(state, foe.boss ? 3 : 1);
  const relic = bossRelics[battle.id];
  const equipment = [...(foe.gear ?? []), ...(relic ? [relic] : [])];
  battle.rewards = { ash: reward, renown, loot, bonus, mailed, mastery, rarity, gear: equipment.filter((id) => !state.owned.includes(id)) };
  addAsh(state, reward);
  for (const [id, count] of entries(loot)) {
    const excess = addItem(state, id, count);
    if (excess) mailed[id] = excess;
  }
  for (const id of equipment) addGear(state, id);
  if (foe.spell && !state.spells.includes(foe.spell)) state.spells.push(foe.spell);
  if (foe.boss && first && !trial && !instance && valid(foes, battle.id)) state.cleared.push(battle.id);
  if (valid(hunts, battle.id)) state.world.hunts[battle.id] = Math.min(9999, (state.world.hunts[battle.id] ?? 0) + 1);
  if (state.bestiary[battle.id]) state.bestiary[battle.id].won = Math.min(9999, state.bestiary[battle.id].won + 1);
  if (trial) state.trial = Math.min(9999, state.trial + 1);
  if (battle.id === 'capstone') state.tiers.unlocked = Math.min(MAX_WORLD_TIER, Math.max(state.tiers.unlocked, battle.tier + 1));
  if (instance) {
    if (instance.kind === 'tower') state.towerBest = Math.max(state.towerBest, state.activity.floor);
    if (state.activity.floor === instance.floors && !state.completed.includes(instance.id)) state.completed.push(instance.id);
  }
  if (state.contract.zone === state.region) state.contract.count = Math.min(goalCount, state.contract.count + 1);
  earnStanding(state, foe.boss ? 'boss' : 'win');
  if (instance && state.activity.floor === instance.floors) earnStanding(state, 'delve');
  log(battle, `Victory · +${reward.toLocaleString('en-US')} Ash.`);
  record(state, `Defeated ${foe.name}. +${reward.toLocaleString('en-US')} Ash.`);
  if (state.cache?.zone === state.region) {
    log(battle, `Recovered ${state.cache.ash.toLocaleString('en-US')} lost Ash.`);
    addAsh(state, state.cache.ash);
    state.cache = null;
  }
}

function suppliesNeeded(state, id, max) {
  const supply = fieldSupplies[id];
  return Boolean(supply && (supply.health && state.vitals.health < max.health || supply.focus && state.vitals.focus < max.focus));
}

function useSupplies(state, id, max) {
  const v = state.vitals;
  if (!suppliesNeeded(state, id, max)) return false;
  const supply = fieldSupplies[id];
  addItem(state, id, -1);
  v.health = Math.min(max.health, v.health + Math.ceil(max.health * supply.health));
  v.focus = Math.min(max.focus, v.focus + Math.ceil(max.focus * supply.focus));
  return true;
}

function resolveAttack(state, foe, max, intent, action, cues) {
  const battle = state.battle;
  const heavy = action === 'heavy';
  const cast = action === 'cast';
  const art = action === 'art' ? activeWeaponArt(state) : null;
  const tool = cast ? spells[state.spell] : max.weapon;
  const name = cast ? tool.name : art ? art.name : heavy ? 'Heavy attack' : 'Light attack';
  const raw = tool.damage + scaledRank(state.ranks[tool.scale]) * (cast ? 1.3 : 1.05) + max.upgrade * (cast ? 2 : 4)
    + (cast ? max.spellDamage : max.bonuses.damage + max.martialDamage);
  const setBonus = heavy && max.counts.cinder === 4 || cast && max.counts.pilgrim === 4;
  const base = raw * (heavy ? 1.7 : art?.power ?? 1) * (setBonus ? 1.2 : 1) *
    (battle.effects.withered ? 0.85 : 1) * (battle.effects.marked ? 1.1 : 1);
  const matchup = effectiveness(foe, art?.element ?? tool.element);
  const result = matchup > 1 ? ' · Effective' : matchup < 1 ? ' · Resisted' : '';
  let damage = Math.max(1, round(base * matchup));
  let rollLabel = '';
  let critical = false;
  if (battle.mode === 'd20') {
    const target = enemyArmorClass(battle, foe);
    const ability = modifier(state, abilityFor(tool.scale));
    const roll = testD20(state.rules, ability + proficiency(state), target, intent === 'open' ? 'advantage' : 'normal', true);
    rollLabel = ` · ${naturalLabel(roll)} vs AC ${target}`;
    if (!roll.passed) {
      cues.push('miss');
      log(battle, `${name}${rollLabel} · Miss.`);
      return false;
    }
    damage = Math.max(1, round((rollDamage(state.rules, base, roll.critical) + ability) * matchup));
    critical = roll.critical;
    if (critical) rollLabel += ' · Critical';
  }
  cues.push(critical ? 'critical' : cast || art ? 'cast' : heavy ? 'heavy' : 'hit');
  battle.hp = Math.max(0, battle.hp - damage);
  if (art) applyEffect(battle, 'marked', 1);
  log(battle, `${name}${rollLabel} · ${damage} damage${result}.`);
  battle.bleed += (tool.bleed ?? 0) + (tool.bleed ? Math.floor(state.ranks.arcane / 7) : 0) + (art?.bleed ?? 0);
  if (battle.bleed >= 100) {
    battle.hp = Math.max(0, battle.hp - Math.ceil(battle.max * 0.14));
    battle.bleed = 0;
    log(battle, 'Hemorrhage fractures the enemy’s guard.');
  }
  battle.poise += (heavy ? 24 : cast ? 12 : art?.poise ?? 9) + (cast ? 0 : max.bonuses.poise);
  if (battle.poise < foe.poise) return false;
  battle.poise = 0;
  cues.push('stagger');
  log(battle, 'Poise broken. The enemy loses its turn.');
  return true;
}

function resolveEnemyAction(state, max, intent, action, cues) {
  const battle = state.battle;
  const v = state.vitals;
  const d20 = battle.mode === 'd20';
  const dodge = action === 'dodge' && intent !== 'track';
  if (!d20 && dodge) {
    cues.push('dodge');
    log(battle, 'You evade the attack.');
    return;
  }
  let multiplier = 1;
  let savedBlight = false;
  let rollLabel = '';
  if (d20 && intent === 'blight') {
    const dc = Math.min(19, 11 + Math.floor(battle.power / 14));
    const roll = testD20(state.rules, modifier(state, 'con'), dc);
    savedBlight = roll.passed;
    if (savedBlight) multiplier = 0.5;
    rollLabel = ` · CON save ${naturalLabel(roll)} vs DC ${dc}`;
  } else if (d20) {
    const ac = playerArmorClass(state, max) + (action === 'guard' ? 2 : 0);
    const roll = testD20(state.rules, 2 + Math.floor(battle.power / 14), ac, dodge ? 'disadvantage' : 'normal', true);
    rollLabel = ` · ${naturalLabel(roll)} vs AC ${ac}`;
    if (!roll.passed) {
      cues.push(dodge ? 'dodge' : 'miss');
      log(battle, `${intents[intent].name}${rollLabel} · Miss.`);
      return;
    }
    if (roll.critical) {
      rollLabel += ' · Critical';
      multiplier = 2;
    }
  }
  const block = action === 'guard' ? max.guard : action === 'dodge' ? 0.22 : 0;
  const protection = max.armor / (max.armor + 54);
  const companion = state.companion === 'brann' ? 0.88 : 1;
  const mitigation = battle.effects.resolve ? 0.85 : 1;
  const damage = Math.max(1, round(battle.power * intents[intent].damage * (1 - block) * (1 - protection) * companion * multiplier * mitigation));
  v.health = Math.max(0, v.health - damage);
  cues.push(action === 'guard' ? 'guard' : multiplier === 2 ? 'critical' : 'hurt');
  if (action === 'guard') applyEffect(battle, 'resolve', 1);
  log(battle, `${action === 'guard' ? 'Guard absorbs the blow' : intents[intent].name}${rollLabel} · ${damage} Health lost.`);
  if (intent === 'heavy' && action !== 'guard') {
    const impact = Math.max(0, 10 - Math.floor(max.poise / 2));
    v.stamina = Math.max(0, v.stamina - impact);
  }
  if (intent !== 'blight' || savedBlight) return;
  battle.blight += action === 'guard' ? 31 : 54;
  if (battle.blight >= 100) {
    battle.blight = 0;
    applyEffect(battle, 'withered', 2);
    cues.push('blight');
    v.health = Math.max(0, v.health - Math.ceil(max.health * 0.16));
    log(battle, 'Blight bursts through your armor.');
  }
}

export class RPG {
  constructor(saved, creation) {
    this.state = restore(saved, creation);
    this.turnCues = [];
    if (!this.state.vitals) full(this.state);
  }

  unlocked(zone) { return valid(zones, zone) && zones[zone].prerequisites.every((id) => this.state.cleared.includes(id)); }
  fighting() { return Boolean(alive(this.state)); }
  amount(id) { return this.state.inventory[id] ?? 0; }
  canPay(cost) { return entries(cost).every(([id, amount]) => this.amount(id) >= amount); }
  merchantPrice(id) {
    const renown = this.state.renown[this.state.region] ?? 0;
    const discount = renown >= 15 ? 0.20 : renown >= 5 ? 0.10 : 0;
    return Math.max(1, Math.round(marketStock[id] * (1 - discount - guildDiscount(this.state.economy))));
  }
  vendor(now = Date.now()) {
    const s = this.state;
    return Object.keys(marketStock).filter((id) => id !== 'core' || this.unlocked('archive')).map((id) =>
      [id, this.merchantPrice(id), Math.floor(marketStock[id] * 0.4), marketRemaining(s.economy, s.region, id, now)]);
  }
  canPrepare() { return !this.state.activity && !this.fighting() && this.state.battle?.outcome !== 'defeat' && !this.inArena(); }
  inArena() { return valid(rivals, this.state.battle?.id); }

  joinGuild(id, name) { return this.canPrepare() && chooseGuild(this.state, id, name); }
  donateGuild() { return this.canPrepare() && donateGuild(this.state); }
  claimGuildRank() { return this.canPrepare() && claimGuildRank(this.state); }
  specialize(id) { return this.canPrepare() && specialize(this.state, id); }
  buyTalent(branch, tier) { return this.canPrepare() && learnTalent(this.state, branch, tier); }
  takeSubclass(index) {
    const s = this.state;
    if (!this.canPrepare() || s.level < 5 || ![0, 1, 2].includes(index) || index === s.subclass) return false;
    const before = build(s);
    s.subclass = index;
    adjustVitals(s, before);
    return true;
  }

  chooseTier(tier) {
    const s = this.state;
    if (!this.canPrepare() || !Number.isInteger(tier) || tier < 1 || tier > s.tiers.unlocked) return false;
    s.tiers.selected = tier;
    return true;
  }

  beginCapstone(difficulty, mode) {
    const s = this.state;
    if (!this.canPrepare() || !valid(difficulties, difficulty) || s.tiers.selected !== s.tiers.unlocked ||
      s.tiers.unlocked >= MAX_WORLD_TIER || s.level < capstoneLevel(s.tiers.selected)) return false;
    const foe = capstoneFoe(s);
    this.setBattle('capstone', foe.hp, foe.attack, difficulty, mode);
    return true;
  }
  claimMail(id) { return this.canPrepare() && claimDelivery(this.state, id); }
  vault(direction, amount) { return this.canPrepare() && moveVault(this.state, direction, amount); }
  transfer(direction, id, count) { return this.canPrepare() ? transferItem(this.state, direction, id, count) : 0; }
  storeGear(direction, id) {
    const s = this.state;
    if (!this.canPrepare() || !s.owned.includes(id)) return false;
    const stored = s.storage.gear.includes(id);
    if (direction === 'deposit' && !stored && !Object.values(s.equipment).includes(id)) s.storage.gear.push(id);
    else if (direction === 'withdraw' && stored) s.storage.gear = s.storage.gear.filter((key) => key !== id);
    else return false;
    return true;
  }
  upgradePack() {
    const s = this.state;
    const next = backpacks[s.storage.tier + 1];
    if (!this.canPrepare() || !next || s.ash < next.ash) return false;
    addAsh(s, -next.ash);
    s.storage.tier += 1;
    return true;
  }
  readySupply(slot, id) {
    if (!this.canPrepare() || ![0, 1].includes(slot) || (id !== null && !valid(fieldSupplies, id))) return false;
    this.state.storage.field[slot] = id;
    return true;
  }
  settleExchange(now = Date.now()) { return settleAuctions(this.state.economy, now); }
  listExchange(now = Date.now()) { return this.canPrepare() && listHouseOffers(this.state.economy, now); }
  tradeAuction(id, buyout, now = Date.now()) { return this.canPrepare() && tradeAuction(this.state, id, buyout, now); }
  postAuction(item, quantity, opening, now = Date.now()) { return this.canPrepare() && postAuction(this.state, item, quantity, opening, now); }
  cancelAuction(id, now = Date.now()) { return this.canPrepare() && cancelAuction(this.state.economy, id, now); }

  challengeMode(zone) {
    const challenge = challenges[zone];
    if (!challenge) return 'normal';
    const disadvantaged = build(this.state).weight === 'Heavy' && challenge.skill === 'stealth';
    const helped = this.state.companion === challenge.help;
    if (disadvantaged === helped) return 'normal';
    return helped ? 'advantage' : 'disadvantage';
  }

  attemptChallenge(zone) {
    const s = this.state;
    if (zone !== s.region || !this.canPrepare() || s.rules.checks[zone]) return false;
    const challenge = challenges[zone];
    const result = testD20(s.rules, skillBonus(s, classes[s.identity.origin], challenge.skill), challenge.dc, this.challengeMode(zone));
    s.rules.checks[zone] = result;
    if (result.passed) {
      addItem(s, challenge.item, challenge.count);
      addAsh(s, challenge.ash);
    }
    record(s, `${challenge.title}: ${naturalLabel(result)} vs DC ${challenge.dc} · ${result.passed ? 'Succeeded' : 'Failed'}.`);
    return true;
  }

  shortRest() {
    const s = this.state;
    const max = build(s);
    if (this.fighting() || this.inArena() || s.battle?.outcome === 'defeat' || !s.rules.hitDice
      || (s.vitals.health >= max.health && s.vitals.stamina >= max.stamina)) return false;
    const restored = Math.max(1, die(s.rules, 8) + modifier(s, 'con'));
    const healed = Math.min(restored, max.health - s.vitals.health);
    s.vitals.health += healed;
    s.vitals.stamina = max.stamina;
    s.rules.hitDice -= 1;
    record(s, `Short rest: +${healed} Health and full Stamina.`);
    return true;
  }

  expeditionOpen(id) {
    const entry = expeditions[id];
    return Boolean(entry && this.unlocked(entry.zone) && (!entry.prerequisite || this.state.cleared.includes(entry.prerequisite)));
  }

  questStatus(id) {
    const s = this.state;
    if (!valid(quests, id)) return 'Locked';
    if (s.questClaims.includes(id)) return 'Claimed';
    const quest = quests[id];
    if (!this.unlocked(quest.zone)) return 'Locked';
    if (objectiveMet(quest, s)) return 'Ready';
    if (quest.number) {
      const previous = acts[quest.number - 2];
      if (previous?.zone === quest.zone && !objectiveMet(previous, s)) return 'Locked';
    }
    return 'Open';
  }

  trackQuest(id) {
    if (id === this.state.trackedQuest) {
      this.state.trackedQuest = null;
      return true;
    }
    if (this.questStatus(id) !== 'Open') return false;
    this.state.trackedQuest = id;
    return true;
  }

  claimQuest(id) {
    const s = this.state;
    if (!this.canPrepare() || this.questStatus(id) !== 'Ready') return false;
    const quest = quests[id];
    s.questClaims.push(id);
    if (s.trackedQuest === id) s.trackedQuest = null;
    addAsh(s, quest.reward);
    record(s, `Quest cleared: ${quest.title}. +${quest.reward} Ash.`);
    return true;
  }

  equipTitle(id) {
    if (!earnedHonors(this.state).includes(id)) return false;
    this.state.title = id;
    if (id !== 'initiate') this.state.feats.title = true;
    return true;
  }

  travel(id) {
    const s = this.state;
    if (!this.canPrepare() || !this.unlocked(id) || id === s.region) return false;
    s.region = id;
    s.world.steps = Math.min(999999, s.world.steps + 1);
    s.battle = null;
    record(s, `Arrived at ${zones[id].name}.`);
    return true;
  }

  rest() {
    if (this.fighting() || this.state.activity || this.inArena()) return false;
    this.state.battle = null;
    full(this.state);
    this.state.rules.hitDice = maxHitDice(this.state.level);
    record(this.state, `Rested at ${zones[this.state.region].site}.`);
    return true;
  }

  forage() {
    const s = this.state;
    if (!this.canPrepare() || s.found.includes(s.region)) return false;
    s.found.push(s.region);
    addItem(s, zones[s.region].find, 3);
    record(s, `Explored ${zones[s.region].terrain.split(' · ')[0]}. Found supplies.`);
    return true;
  }

  scoutPath(index) {
    const s = this.state;
    if (!this.canPrepare() || ![0, 1].includes(index)) return false;
    const key = s.region + '-' + index;
    if (s.world.visited.includes(key)) return false;
    s.world.visited.push(key);
    s.world.steps = Math.min(999999, s.world.steps + 1);
    addItem(s, index === 0 ? zones[s.region].find : 'salve', 2);
    record(s, `Scouted ${sites[s.region].paths[index]}. Recovered supplies.`);
    return true;
  }

  levelUp(stat, amount = 1) {
    const s = this.state;
    const ascension = stat === 'ascension' && ranksMaxed(s);
    if (!this.canPrepare() || (!ascension && !valid(stats, stat))) return 0;
    const before = build(s);
    let raised = 0;
    while (raised < amount && s.level < MAX_LEVEL && (ascension || s.ranks[stat] < MAX_RANK) && s.ash >= levelCost(s.level)) {
      s.ash -= levelCost(s.level);
      s.level += 1;
      if (ascension) s.ascension += 1;
      else s.ranks[stat] += 1;
      raised += 1;
    }
    if (raised) adjustVitals(s, before);
    return raised;
  }

  equip(id, requestedSlot) {
    const s = this.state;
    if (!this.canPrepare() || !s.owned.includes(id) || s.storage.gear.includes(id) || !meets(s, gear[id])) return false;
    const slot = requestedSlot ?? (gear[id].slot === 'ring' ? (s.equipment.ring1 ? 'ring2' : 'ring1') : gear[id].slot);
    if (!valid(slots, slot) || !fitsSlot(gear[id], slot)) return false;
    const before = build(s);
    if (slot === 'ring1' && s.equipment.ring2 === id) s.equipment.ring2 = null;
    if (slot === 'ring2' && s.equipment.ring1 === id) s.equipment.ring1 = null;
    s.equipment[slot] = id;
    adjustVitals(s, before);
    if (build(s).counts.reed === 4) s.feats.reedSet = true;
    return true;
  }

  unequip(slot) {
    const s = this.state;
    if (!this.canPrepare() || slot === 'weapon' || !valid(slots, slot) || !s.equipment[slot]) return false;
    const before = build(s);
    s.equipment[slot] = null;
    adjustVitals(s, before);
    return true;
  }

  storePreset(index) {
    const s = this.state;
    if (!this.canPrepare() || !Number.isInteger(index) || index < 0 || index >= s.presets.length) return false;
    s.presets[index] = { equipment: { ...s.equipment }, spell: s.spell, oath: s.oath };
    return true;
  }

  applyPreset(index) {
    const s = this.state;
    const preset = s.presets[index];
    if (!this.canPrepare() || !preset || Object.values(preset.equipment).some((id) => s.storage.gear.includes(id))) return false;
    const before = build(s);
    s.equipment = savedEquipment(s, preset.equipment, s.equipment);
    s.oath = preset.oath;
    s.spell = preset.spell;
    adjustVitals(s, before);
    if (build(s).counts.reed === 4) s.feats.reedSet = true;
    return true;
  }

  attune(id) {
    if (!this.canPrepare() || !this.state.spells.includes(id) || !meets(this.state, spells[id])) return false;
    this.state.spell = id;
    return true;
  }

  takeOath(id) {
    if (!this.canPrepare() || !valid(oaths, id)) return false;
    this.state.oath = id;
    return true;
  }

  recruit(id) {
    if (!this.canPrepare() || !valid(companions, id) || !this.unlocked(companions[id].zone)) return false;
    this.state.companion = this.state.companion === id ? null : id;
    if (this.state.companion === 'ilex') this.state.feats.ilex = true;
    return true;
  }

  craft(id) {
    if (!this.canPrepare() || !valid(recipes, id)) return false;
    const s = this.state;
    const recipe = recipes[id];
    if (!this.canPay(recipe.cost) || (recipe.gear && s.owned.includes(recipe.gear))) return false;
    payMaterials(s, recipe.cost);
    if (recipe.gear) addGear(s, recipe.gear);
    else addItem(s, recipe.makes, 1);
    if (recipeProfessions[id]) train(s, recipeProfessions[id], 3);
    earnStanding(s, 'craft');
    return true;
  }

  reinforce() {
    const s = this.state;
    const { grade, material, quantity, ash } = upgradeCost(s);
    if (!this.canPrepare() || grade >= MAX_UPGRADE || this.amount(material) < quantity || s.ash < ash) return false;
    addItem(s, material, -quantity);
    addAsh(s, -ash);
    s.upgrades[s.equipment.weapon] = grade + 1;
    train(s, 'blacksmithing', 2);
    earnStanding(s, 'craft');
    return true;
  }

  canSkin() {
    const { battle } = this.state;
    return Boolean(!this.inArena() && battle?.outcome === 'victory' && !battle.skinned && (battle.id === 'bramble'
      || ['Hound', 'Hart', 'Boar', 'Basilisk', 'Wyvern'].includes(hunts[battle.id]?.family)));
  }

  gather(id, now = Date.now()) {
    const s = this.state;
    if (!Object.hasOwn(professions, id) || !this.canPrepare()) return false;
    const job = professions[id];
    if (id === 'skinning') {
      if (!this.canSkin()) return false;
      s.battle.skinned = true;
      addItem(s, 'hide', 1 + jobRank(s, id));
    } else {
      const key = s.region + '-' + id;
      if (!job.harvest || s.trades.ready[key] > now) return false;
      for (const [item, count] of entries(job.harvest)) addItem(s, item, count + Math.floor((jobRank(s, id) - 1) / 2));
      if (id === 'mining' && ['ember', 'crown'].includes(s.region)) addItem(s, 'core', 1);
      s.trades.ready[key] = now + 30_000;
    }
    train(s, id, 3);
    record(s, `${job.name}: recovered supplies in ${zones[s.region].name}.`);
    return true;
  }

  temper(id) {
    const s = this.state;
    const weapon = s.equipment.weapon;
    if (!this.canPrepare() || !valid(tempers, id)) return false;
    const current = s.trades.weapons[weapon];
    const { grade, material, quantity, ash } = temperCost(current, id);
    if (grade >= MAX_QUALITY || s.ash < ash || this.amount(material) < quantity) return false;
    addItem(s, material, -quantity);
    addAsh(s, -ash);
    s.trades.weapons[weapon] = { ...current, temper: id, grade: grade + 1, master: current?.master ?? 0 };
    train(s, 'blacksmithing', 3);
    return true;
  }

  masterwork() {
    const s = this.state;
    const id = s.equipment.weapon;
    const { stage, grade, cost, ash } = masterworkCost(s);
    if (!this.canPrepare() || stage >= MAX_QUALITY || (s.upgrades[id] ?? 0) < grade || !this.canPay(cost) || s.ash < ash) return false;
    payMaterials(s, cost);
    addAsh(s, -ash);
    s.trades.weapons[id] = { ...s.trades.weapons[id], master: stage + 1, temper: s.trades.weapons[id]?.temper ?? null };
    train(s, 'blacksmithing', 5);
    return true;
  }

  socket(type, item) {
    const s = this.state;
    const weapon = s.equipment.weapon;
    const current = s.trades.weapons[weapon] ?? {};
    if (!this.canPrepare() || !valid(sockets, type) || !valid(sockets[type], item) || !this.amount(item) || current[type] === item) return false;
    const before = build(s);
    addItem(s, item, -1);
    s.trades.weapons[weapon] = { ...current, [type]: item };
    adjustVitals(s, before);
    return true;
  }

  use(id) {
    if (!this.canPrepare() || !valid(items, id) || items[id].type !== 'Consumable' || this.amount(id) < 1) return false;
    const used = useSupplies(this.state, id, build(this.state));
    if (used) this.state.feats.remedy = true;
    return used;
  }

  trade(id, selling, quantity = 1, now = Date.now()) {
    const s = this.state;
    if (!this.canPrepare() || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) return false;
    const listing = this.vendor(now).find(([item]) => item === id);
    if (!listing) return false;
    const [, price, resale, remaining] = listing;
    if (selling) {
      if (this.amount(id) < quantity || s.ash + resale * quantity > ASH_LIMIT) return false;
      addAsh(s, resale * quantity);
      addItem(s, id, -quantity);
      s.feats.sale = true;
    } else {
      if (s.ash < price * quantity || remaining < quantity || itemRoom(s, id) < quantity) return false;
      addAsh(s, -price * quantity);
      addItem(s, id, quantity);
      recordMarketPurchase(s.economy, s.region, id, quantity, now);
    }
    earnStanding(s, 'trade');
    record(s, `${selling ? 'Sold' : 'Bought'} ${quantity} × ${items[id].name}.`);
    return true;
  }

  claimContract() {
    const s = this.state;
    const c = s.contract;
    if (!this.canPrepare() || c.count < goalCount) return false;
    addAsh(s, 200 + Math.min(20, c.index) * 90 + levelCost(Math.min(s.level, MAX_LEVEL - 1)));
    addItem(s, 'iron', 3);
    s.contract = makeContract(s.cleared, Math.min(9999, c.index + 1));
    s.feats.contract = true;
    earnStanding(s, 'contract');
    return true;
  }

  giveStone() {
    const s = this.state;
    if (!this.canPrepare() || s.rookQuest || s.region !== 'ashroot' || !this.amount('stone')) return false;
    addItem(s, 'stone', -1);
    s.rookQuest = true;
    addGear(s, 'wayfarer-charm');
    addAsh(s, 130);
    return true;
  }

  chooseEnding(id) {
    const s = this.state;
    if (!this.canPrepare() || s.ending || !s.cleared.includes('king') || !valid(endings, id)) return false;
    s.ending = id;
    return true;
  }

  begin(id, difficulty, mode = 'classic') {
    const s = this.state;
    if (!this.canPrepare() || !valid(difficulties, difficulty)) return false;
    const zone = zones[s.region];
    const trial = id === 'trial';
    if (trial ? !s.ending || s.region !== 'crown' : (id !== zone.boss && id !== zone.enemy) || s.cleared.includes(id)) return false;
    const foe = foes[id];
    const depth = Math.min(s.trial, 30);
    const hp = trial ? 150 + s.level * 1.05 + depth * 10 : foe.hp;
    const power = trial ? 26 + s.level * 0.07 + depth : foe.attack;
    this.setBattle(id, hp, power, difficulty, mode);
    if (!trial) {
      const entry = s.bestiary[id] ?? { seen: 0, won: 0 };
      entry.seen = Math.min(9999, entry.seen + 1);
      s.bestiary[id] = entry;
    }
    return true;
  }

  setBattle(id, health, attack, difficulty, mode) {
    const s = this.state;
    const multiplier = difficulties[difficulty];
    const tier = valid(rivals, id) ? 1 : s.tiers.selected;
    const hp = Math.min(4000, round(health * (0.5 + multiplier * 0.5) * tierScale(tier)));
    const power = Math.min(250, round(attack * multiplier * tierScale(tier)));
    s.battle = { id, hp, max: hp, power, tier, turn: 0, poise: 0, bleed: 0, blight: 0, effects: {}, difficulty, mode: valid(ruleModes, mode) ? mode : 'classic', outcome: null, log: [] };
  }

  startDuel(id, difficulty, mode) {
    if (!this.canPrepare() || !valid(rivals, id) || !valid(difficulties, difficulty)) return false;
    const s = this.state;
    const rival = rivals[id];
    s.arena.returnVitals = { ...s.vitals };
    full(s);
    this.setBattle(id, rival.hp + Math.floor(s.level * 0.75), rival.power + Math.floor(s.level / 15), difficulty, mode);
    return true;
  }

  beginHunt(id, difficulty, mode) {
    const foe = hunts[id];
    if (!this.canPrepare() || !foe || foe.zone !== this.state.region || !valid(difficulties, difficulty)) return false;
    this.setBattle(id, foe.hp, foe.attack, difficulty, mode);
    return true;
  }

  loseDuel() {
    const { arena } = this.state;
    arena.losses = Math.min(9999, arena.losses + 1);
    arena.rating = Math.max(0, arena.rating - 12);
  }

  startExpedition(id, difficulty, mode = 'classic') {
    const s = this.state;
    if (!this.canPrepare() || !this.expeditionOpen(id) || !valid(difficulties, difficulty)) return false;
    const entry = expeditions[id];
    const floor = entry.kind === 'tower' && s.towerBest < entry.floors ? s.towerBest + 1 : 1;
    s.activity = { id, floor };
    s.region = entry.zone;
    const foe = expeditionFoe(entry, floor, s.level);
    this.setBattle(id, foe.hp, foe.attack, difficulty, mode);
    return true;
  }

  advanceExpedition() {
    const s = this.state;
    if (s.battle?.outcome !== 'victory' || !s.activity) return false;
    const entry = expeditions[s.activity.id];
    if (s.activity.floor >= entry.floors) return false;
    s.activity.floor += 1;
    const foe = expeditionFoe(entry, s.activity.floor, s.level);
    this.setBattle(entry.id, foe.hp, foe.attack, s.battle.difficulty, s.battle.mode);
    return true;
  }

  leave() {
    const s = this.state;
    if (!s.battle) return false;
    if (this.inArena()) {
      if (!s.battle.outcome) this.loseDuel();
      if (s.arena.returnVitals) s.vitals = s.arena.returnVitals;
      else full(s);
      s.arena.returnVitals = null;
    } else if (s.battle.outcome === 'defeat') full(s);
    s.activity = null;
    s.battle = null;
    return true;
  }

  turn(action) {
    const s = this.state;
    if (!this.fighting() || (action !== 'wait' && !canAct(s, action))) return false;
    const cues = this.turnCues = [];
    const battle = s.battle;
    const v = s.vitals;
    const max = build(s);
    const foe = foeFor(s);
    const intent = currentIntent(s);
    if (battle.effects.renewal) v.health = Math.min(max.health, v.health + Math.ceil(max.health * 0.04));
    const field = fieldActions[action];
    if (field !== undefined) {
      const id = s.storage.field[field];
      useSupplies(s, id, max);
      if (id === 'stew') applyEffect(battle, 'renewal', 2);
      s.feats.remedy = true;
      log(battle, `You use ${items[id].name}.`);
      cues.push('heal');
    } else if (action !== 'wait') {
      const [pool, cost] = costs(s)[action];
      v[pool] -= cost;
    }
    const attacks = ['light', 'heavy', 'cast', 'art'];
    const staggered = attacks.includes(action) && resolveAttack(s, foe, max, intent, action, cues);
    if (action === 'heal') {
      v.health = Math.min(max.health, v.health + Math.ceil(max.health * 0.47));
      battle.blight = Math.max(0, battle.blight - 24);
      log(battle, 'The flask restores Health.');
      cues.push('heal');
    } else if (action === 'focus') {
      v.focus = Math.min(max.focus, v.focus + Math.ceil(max.focus * 0.6));
      log(battle, 'The flask restores Focus.');
      cues.push('heal');
    } else if (action === 'wait') {
      log(battle, 'You catch your breath.');
    }

    if (!this.inArena() && battle.hp > 0 && (battle.turn + 1) % 3 === 0) {
      if (s.companion === 'ilex') {
        const arrow = 13 + round(s.level * 0.11);
        battle.hp = Math.max(0, battle.hp - arrow);
        log(battle, `Ilex lands a shot for ${arrow} damage.`);
        cues.push('hit');
      }
      if (s.companion === 'rook') {
        v.health = Math.min(max.health, v.health + Math.ceil(max.health * 0.1));
        log(battle, 'Rook tends your wounds.');
      }
    }
    if (!battle.hp) {
      defeatEnemy(s, foe);
      cues.push('loot');
      return true;
    }

    if (!staggered && intents[intent].damage) resolveEnemyAction(s, max, intent, action, cues);
    if (!v.health) {
      battle.outcome = 'defeat';
      if (this.inArena()) {
        this.loseDuel();
        log(battle, 'Duel lost · −12 arena rating.');
        cues.push('defeat');
        return true;
      }
      s.cache = s.ash ? { ash: s.ash, zone: s.region } : null;
      s.ash = 0;
      log(battle, 'Fallen · Win an encounter here to recover your Ash.');
      record(s, `Fell to ${foe.name}. Ash can be recovered in ${zones[s.region].name}.`);
      cues.push('defeat');
      return true;
    }
    const heat = s.region === 'ember' && intent === 'heavy' && !staggered ? 4 : 0;
    v.stamina = Math.min(max.stamina, v.stamina + max.recover + (action === 'wait' ? 10 : 0) - heat);
    tickEffects(battle);
    battle.turn += 1;
    return true;
  }
}
