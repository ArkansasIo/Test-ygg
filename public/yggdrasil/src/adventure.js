import { hunts } from './hunts.js';

export const localRealms = {
  lantern: { name: 'Lantern Realm', detail: 'The campaign as told by the Lantern Watch.' },
  eclipse: { name: 'Eclipse Realm', detail: 'A shadowed local realm with different weather cycles.' },
};

export const atlas = {
  ashroot: { continent: 'Aelmoor', country: 'Lantern Marches', city: 'Lanternwatch', town: 'The Thorn Gate', village: 'Rook’s Hamlet',
    valley: 'Ashroot Vale', underground: 'dungeon-1' },
  archive: { continent: 'Aelmoor', country: 'The Drowned Principality', city: 'Drowned Archive', town: 'Silt Stair', village: 'Reed Quay',
    valley: 'Silt Valley', underground: 'dungeon-11' },
  ember: { continent: 'Vardheim', country: 'Cinder Dominion', city: 'Ember Court', town: 'Slagwatch', village: 'Coalbridge',
    valley: 'Scoria Valley', underground: 'dungeon-27' },
  crown: { continent: 'The High Bough', country: 'Crownlands', city: 'The Nameless Court', town: 'Eclipse Gallery', village: 'Last Signpost',
    valley: 'Eclipse Hollow', underground: 'dungeon-40' },
};

export const sites = {
  ashroot: { terrain: 'Rootwood', climates: ['Low mist', 'Clear skies', 'Lantern rain'], paths: ['Hedgewatch Trail', 'Wayfarer Campsite'] },
  archive: { terrain: 'Flooded ruins', climates: ['River fog', 'Drizzle', 'Rising tide'], paths: ['Reedglass Causeway', 'Flooded Shelves'] },
  ember: { terrain: 'Volcanic foundries', climates: ['Sootfall', 'Dry heat', 'Copper haze'], paths: ['Toll of Brass', 'Abandoned Kiln'] },
  crown: { terrain: 'Sky roots', climates: ['Eclipse haze', 'High winds', 'Starlight'], paths: ['Raven Perch', 'Rootbridge'] },
};

export const rivals = {
  'arena-iri': { name: 'Iri, Lantern Duelist', weakness: 'gloom', patterns: ['quick', 'sweep', 'open'], hp: 85, power: 13, poise: 28, points: 24 },
  'arena-varn': { name: 'Varn, Reed Vanguard', weakness: 'flame', resist: 'steel', patterns: ['track', 'heavy', 'open'], hp: 115, power: 17, poise: 42, points: 36 },
  'arena-sile': { name: 'Sile, Crown Challenger', weakness: 'radiance', resist: 'gloom', patterns: ['blight', 'track', 'heavy', 'open'], hp: 146, power: 22, poise: 48, points: 52 },
};

const bounded = (n, max) => Number.isSafeInteger(n) ? Math.max(0, Math.min(n, max)) : 0;
const periods = ['Dawn', 'Day', 'Dusk', 'Night'];

export function restoreWorld(input) {
  const validPaths = Object.keys(sites).flatMap((zone) => [zone + '-0', zone + '-1']);
  const wins = Object.fromEntries(Object.entries(input?.hunts ?? {}).filter(([id, count]) => Object.hasOwn(hunts, id) && bounded(count, 9999))
    .map(([id, count]) => [id, bounded(count, 9999)]));
  return { steps: bounded(input?.steps, 999999), visited: validPaths.filter((id) => Array.isArray(input?.visited) && input.visited.includes(id)),
    realm: Object.hasOwn(localRealms, input?.realm) ? input.realm : 'lantern', hunts: wins };
}

export function environmentFor(state, zone) {
  const site = sites[zone];
  const step = state.world.steps + (state.world.realm === 'eclipse' ? 5 : 0);
  return { ...site, period: periods[Math.floor(step / 2) % periods.length],
    climate: site.climates[(step + Object.keys(sites).indexOf(zone)) % site.climates.length] };
}

export function restoreArena(input) {
  return { rating: bounded(input?.rating, 9999), wins: bounded(input?.wins, 9999), losses: bounded(input?.losses, 9999), returnVitals: null };
}

export function arenaRank(rating) {
  if (rating >= 300) return 'Crown';
  if (rating >= 140) return 'Gold';
  if (rating >= 50) return 'Silver';
  return 'Bronze';
}
