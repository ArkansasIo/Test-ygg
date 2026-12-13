import { classPaths } from './status-effects.js';

export const TALENT_LEVELS = [1, 80, 160, 240, 320, 400, 480, 560, 640, 720];
export const TALENT_POINT_INTERVAL = 30;

export const talentPerkAmounts = {
  health: 3,
  focus: 2,
  guard: 0.01,
  stamina: 2,
  recovery: 1,
  weapon: 1,
  spell: 1,
};

const talentDescriptions = {
  health: 'maximum Health', focus: 'maximum Focus', guard: 'damage blocked', stamina: 'maximum Stamina',
  recovery: 'Stamina recovery per turn', weapon: 'base weapon damage', spell: 'base spell damage',
};

const talentNames = {
  health: ['Field Dressing', 'Iron Lungs', 'Deep Roots', 'Unbroken Line', 'Steady Pulse', 'Cinder Skin', 'Lasting Resolve', 'Stone Heart', 'Second Wind', 'Unshaken'],
  focus: ['Kindled Thought', 'Clear Channel', 'Quiet Mind', 'Measured Breath', 'Star Script', 'Deep Current', 'Stillness', 'Bright Memory', 'True North', 'Open Sky'],
  guard: ['Set Stance', 'Shield Angle', 'Firm Ground', 'Brace for Impact', 'Hold the Line', 'Iron Vow', 'Counterweight', 'Unmoved', 'Perfect Guard', 'Last Bastion'],
  stamina: ['Sure Footing', 'Light Step', 'Long Stride', 'Quick Recovery', 'Wind Reader', 'Flowing Form', 'Fleet Hands', 'Untiring', 'Swift Return', 'Endless Road'],
  recovery: ['Restful Pace', 'Open Path', 'Gentle Rhythm', 'Easy Breath', 'Roadcraft', 'Soft Landing', 'Rolling Guard', 'Swift Reset', 'Long Vigil', 'Ever Ready'],
  weapon: ['True Edge', 'Strong Grip', 'Focused Strike', 'Measured Force', 'Battle Rhythm', 'Keen Timing', 'Heavy Hand', 'Breaking Point', 'Masterstroke', 'Perfect Form'],
  spell: ['First Spark', 'Bright Sigil', 'Resonance', 'Ember Memory', 'Open Circuit', 'Deep Wellspring', 'Focused Prayer', 'Luminous Thread', 'Elder Flame', 'Final Revelation'],
};

export function talentPointsForLevel(level) {
  return Math.floor(Math.max(1, Math.min(720, Number.isSafeInteger(level) ? level : 1)) / TALENT_POINT_INTERVAL);
}

export function talentTree(origin) {
  return classPaths(origin).map((path, branch) => ({
    ...path,
    branch,
    nodes: TALENT_LEVELS.map((level, tier) => ({
      id: `${branch}-${tier}`,
      branch,
      tier,
      level,
      name: talentNames[path.perk][tier],
      effect: `+${path.perk === 'guard' ? talentPerkAmounts[path.perk] * 100 + '%' : talentPerkAmounts[path.perk]} ${talentDescriptions[path.perk]}.`,
    })),
  }));
}

export function canLearnTalent(state, branch, tier) {
  if (!Number.isInteger(branch) || !Number.isInteger(tier)) return false;
  const tree = talentTree(state.identity.origin);
  const node = tree[branch]?.nodes[tier];
  if (!node || state.level < node.level || talentPointsForLevel(state.level) <= state.talents.length || state.talents.includes(node.id)) return false;
  return tier === 0 || state.talents.includes(`${branch}-${tier - 1}`);
}

export function learnTalent(state, branch, tier) {
  if (!canLearnTalent(state, branch, tier)) return false;
  state.talents.push(`${branch}-${tier}`);
  return true;
}

export function restoreTalents(input, level, origin) {
  if (!Array.isArray(input)) return [];
  const earned = talentPointsForLevel(level);
  const selected = [];
  for (const id of [...new Set(input)]) {
    if (selected.length >= earned || typeof id !== 'string' || !/^[0-2]-[0-9]$/.test(id)) continue;
    const [branch, tier] = id.split('-').map(Number);
    const node = talentTree(origin)[branch]?.nodes[tier];
    if (!node || level < node.level || (tier > 0 && !selected.includes(`${branch}-${tier - 1}`))) continue;
    selected.push(id);
  }
  return selected;
}

export function activeTalentCount(state) {
  if (![0, 1, 2].includes(state.subclass)) return 0;
  const prefix = `${state.subclass}-`;
  return state.talents.filter((id) => id.startsWith(prefix)).length;
}

export function talentSummary(state) {
  const earned = talentPointsForLevel(state.level);
  return { earned, spent: state.talents.length, available: Math.max(0, earned - state.talents.length) };
}
