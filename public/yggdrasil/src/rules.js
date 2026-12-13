export const abilities = {
  str: { name: 'Strength', ranks: ['strength'] },
  dex: { name: 'Dexterity', ranks: ['dexterity'] },
  con: { name: 'Constitution', ranks: ['vigor', 'endurance'] },
  int: { name: 'Intelligence', ranks: ['intelligence'] },
  wis: { name: 'Wisdom', ranks: ['mind', 'faith'] },
  cha: { name: 'Charisma', ranks: ['faith', 'arcane'] },
};

export const skills = {
  athletics: { name: 'Athletics', ability: 'str' },
  stealth: { name: 'Stealth', ability: 'dex' },
  arcana: { name: 'Arcana', ability: 'int' },
  perception: { name: 'Perception', ability: 'wis' },
  persuasion: { name: 'Persuasion', ability: 'cha' },
};

export const challenges = {
  ashroot: { title: 'Pass the thorn watch', skill: 'stealth', dc: 12, item: 'leaf', count: 3, ash: 25, help: 'rook' },
  archive: { title: 'Decipher the drowned sigil', skill: 'arcana', dc: 13, item: 'crystal', count: 3, ash: 65, help: 'ilex' },
  ember: { title: 'Clear the broken foundry bridge', skill: 'athletics', dc: 14, item: 'iron', count: 4, ash: 100, help: 'brann' },
  crown: { title: 'Spot the hidden root crossing', skill: 'perception', dc: 15, item: 'core', count: 2, ash: 150, help: 'ilex' },
};

export const ruleModes = { classic: 'Classic', d20: 'D20 combat' };
const scaleAbility = { strength: 'str', dexterity: 'dex', endurance: 'con', vigor: 'con', intelligence: 'int', mind: 'wis', faith: 'wis', arcane: 'cha' };
const bounded = (value, low, high, fallback) => Number.isSafeInteger(value) ? Math.max(low, Math.min(high, value)) : fallback;
const choices = ['normal', 'advantage', 'disadvantage'];

export function restoreRules(input, fallbackSeed, level) {
  const checks = {};
  for (const [zone, challenge] of Object.entries(challenges)) {
    const result = input?.checks?.[zone];
    if (!Array.isArray(result?.rolls) || ![1, 2].includes(result.rolls.length) || !result.rolls.every((value) => Number.isInteger(value) && value >= 1 && value <= 20)) continue;
    const total = bounded(result.total, -10, 50, 0);
    checks[zone] = { rolls: [...result.rolls], total, passed: total >= challenge.dc, mode: choices.includes(result.mode) ? result.mode : 'normal' };
  }
  const maximum = maxHitDice(level);
  return {
    seed: bounded(input?.seed, 0, 0xffffffff, fallbackSeed),
    hitDice: bounded(input?.hitDice, 0, maximum, maximum),
    checks,
  };
}

export function abilityScore(state, key) {
  const ranks = abilities[key].ranks;
  const mean = ranks.reduce((sum, stat) => sum + state.ranks[stat], 0) / ranks.length;
  return Math.min(30, Math.max(3, 6 + Math.round(mean / 2)));
}

export function modifier(state, key) { return Math.floor((abilityScore(state, key) - 10) / 2); }
export function proficiency(state) { return 2 + Math.floor((Math.min(20, state.level) - 1) / 4); }
export function abilityFor(scale) { return scaleAbility[scale] ?? 'str'; }

export function trained(origin, skill) {
  const native = abilities[skills[skill].ability].ranks;
  const top = Object.values(origin.ranks).sort((a, b) => b - a)[1];
  return native.some((stat) => origin.ranks[stat] >= top && top >= 10);
}

export function skillBonus(state, origin, skill) {
  return modifier(state, skills[skill].ability) + (trained(origin, skill) ? proficiency(state) : 0);
}

export function die(rules, faces) {
  rules.seed = (Math.imul(rules.seed, 1664525) + 1013904223) >>> 0;
  return 1 + Math.floor(rules.seed / 0x100000000 * faces);
}

export function testD20(rules, bonus, target, mode = 'normal', attack = false) {
  const rolls = [die(rules, 20)];
  if (mode !== 'normal') rolls.push(die(rules, 20));
  const face = mode === 'disadvantage' ? Math.min(...rolls) : Math.max(...rolls);
  const total = face + bonus;
  const critical = attack && face === 20;
  const passed = critical || (total >= target && (!attack || face !== 1));
  return { rolls, total, passed, critical, mode };
}

export function playerArmorClass(state, build) {
  return 10 + modifier(state, 'dex') + Math.min(6, Math.floor(build.armor / 4)) + (state.equipment.offhand ? 2 : 0);
}

export function enemyArmorClass(battle, foe) {
  return Math.min(24, 10 + Math.floor(battle.power / 10) + (foe.boss ? 2 : 0));
}

export function rollDamage(rules, targetAverage, critical) {
  const dice = Math.max(1, Math.round(targetAverage / 3.5)) * (critical ? 2 : 1);
  let result = 0;
  for (let i = 0; i < dice; i += 1) result += die(rules, 6);
  return result;
}

export function maxHitDice(level) { return Math.min(8, 2 + Math.floor((level - 1) / 10)); }

export function naturalLabel(result) {
  const roll = result.rolls.length === 1 ? 'd20 ' + result.rolls[0] : 'd20 ' + result.rolls.join(' / ');
  return `${roll} → ${result.total}`;
}
