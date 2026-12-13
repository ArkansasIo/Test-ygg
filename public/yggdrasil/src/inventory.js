import { gear, items } from './rpg-content.js';

export const ITEM_LIMIT = 9_999;
export const backpacks = [
  { name: 'Pilgrim Pack', capacity: 40, ash: 0 },
  { name: 'Wayfarer Pack', capacity: 80, ash: 120 },
  { name: 'Delver Pack', capacity: 140, ash: 420 },
  { name: 'Rootbound Pack', capacity: 220, ash: 900 },
];

export const fieldSupplies = {
  salve: { health: 0.35, focus: 0 },
  draught: { health: 0, focus: 0.45 },
  stone: { health: 0.30, focus: 0.30 },
  stew: { health: 0.40, focus: 0.20 },
  bandage: { health: 0.20, focus: 0 },
};

const storedItem = (id) => Object.hasOwn(items, id) && items[id].type !== 'Key item';

export function restoreStorage(input, seed) {
  const tier = Number.isInteger(input?.tier) && backpacks[input.tier] ? input.tier : 0;
  const vault = Object.fromEntries(Object.entries(input?.vault ?? {}).filter(([id, count]) =>
    storedItem(id) && Number.isSafeInteger(count) && count > 0).map(([id, count]) => [id, Math.min(ITEM_LIMIT, count)]));
  const field = ['salve', 'draught'].map((fallback, index) => {
    const id = input?.field?.[index];
    return id === null || Object.hasOwn(fieldSupplies, id) ? id : fallback;
  });
  const equipped = Array.isArray(input?.gear) ? input.gear.filter((id) => Object.hasOwn(gear, id)) : [];
  const lootSeed = Number.isInteger(input?.lootSeed) && input.lootSeed >= 0 && input.lootSeed <= 0xffffffff ? input.lootSeed : seed;
  return { tier, vault, field, gear: [...new Set(equipped)], lootSeed };
}

export function packCount(state) {
  return Object.entries(state.inventory).reduce((count, [id, amount]) => count + (storedItem(id) ? amount : 0), 0);
}

export function itemRoom(state, id) {
  const room = ITEM_LIMIT - (state.inventory[id] ?? 0);
  return storedItem(id) ? Math.max(0, Math.min(room, backpacks[state.storage.tier].capacity - packCount(state))) : room;
}

export function transferCount(state, direction, id, amount) {
  if (!storedItem(id) || !['deposit', 'withdraw'].includes(direction)) return 0;
  const deposit = direction === 'deposit';
  const stock = (deposit ? state.inventory[id] : state.storage.vault[id]) ?? 0;
  const room = deposit ? ITEM_LIMIT - (state.storage.vault[id] ?? 0) : itemRoom(state, id);
  const available = Math.min(stock, room);
  if (amount === 'all') return available;
  return Number.isSafeInteger(amount) && amount > 0 && amount <= available ? amount : 0;
}

export function transferItem(state, direction, id, amount) {
  const count = transferCount(state, direction, id, amount);
  if (!count) return 0;
  const [source, target] = direction === 'deposit' ? [state.inventory, state.storage.vault] : [state.storage.vault, state.inventory];
  source[id] -= count;
  target[id] = (target[id] ?? 0) + count;
  return count;
}
