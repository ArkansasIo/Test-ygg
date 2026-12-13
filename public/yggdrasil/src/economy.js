import { items, zones } from './rpg-content.js';
import { itemRoom, ITEM_LIMIT } from './inventory.js';
export { ITEM_LIMIT } from './inventory.js';

export const ASH_LIMIT = 999_999_999;
export const marketStock = { leaf: 25, crystal: 38, iron: 60, core: 160, salve: 85, draught: 95 };
export const auctionItems = { ...marketStock, stone: 125 };
const stockLimits = { leaf: 25, crystal: 20, iron: 20, core: 12, salve: 15, draught: 15 };
const restockTime = 20 * 60_000;
export const auctionTime = 60_000;
const playerLotLimit = 3;
const charterCost = 120;

export const guilds = {
  watch: { name: 'The Lantern Watch', focus: 'Patrols and bosses', detail: 'Road wardens who keep the shrines lit.', bonus: 'Gain extra standing for victories.' },
  caravan: { name: 'The Glass Caravan', focus: 'Trade and supplies', detail: 'Merchants with routes through every region.', bonus: 'Gain standing when you trade and unlock stronger merchant discounts.' },
  forge: { name: 'The Emberwrights', focus: 'Crafting and delves', detail: 'Smiths and delvers who recover ore from buried halls.', bonus: 'Gain extra standing for crafting and expedition clears.' },
  charter: { name: 'Independent Guild', focus: 'Guild contracts', detail: 'A local guild founded by your character.', bonus: 'Gain extra standing when you claim guild contracts.' },
};

export const guildRanks = [
  { name: 'Initiate', at: 0, reward: null },
  { name: 'Sworn', at: 8, reward: { ash: 90, item: 'salve', quantity: 2 } },
  { name: 'Officer', at: 24, reward: { ash: 220, item: 'iron', quantity: 4 } },
  { name: 'Warden', at: 50, reward: { ash: 450, item: 'core', quantity: 2 } },
];

const houseOffers = [
  { item: 'leaf', quantity: 3, opening: 36, buyout: 62, rival: 51, seller: 'Iris of the Causeway' },
  { item: 'crystal', quantity: 2, opening: 46, buyout: 69, rival: 58, seller: 'Silt Stair Broker' },
  { item: 'iron', quantity: 2, opening: 72, buyout: 102, rival: 90, seller: 'Brann’s Apprentice' },
];
const idOf = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);
const int = (value, min, max, fallback = min) => Number.isSafeInteger(value) ? Math.max(min, Math.min(max, value)) : fallback;
const localName = (value) => typeof value === 'string' ? [...value.trim().replace(/[\u0000-\u001f\u007f]/g, '')].slice(0, 24).join('').trim() : '';
const safeTime = (value) => int(value, 1, 9_999_999_999_999);
const deliverySubjects = {
  win: 'Auction won', buyout: 'Buyout delivery', outbid: 'Outbid refund', sold: 'Auction proceeds', returned: 'Unsold stock',
  canceled: 'Canceled listing', reward: 'Guild rank supplies', overflow: 'Backpack overflow',
};

export function restoreEconomy(input) {
  const member = input?.guild ?? {};
  const charter = localName(member.charter);
  const active = idOf(guilds, member.active) && (member.active !== 'charter' || charter) ? member.active : null;
  const standing = Object.fromEntries(Object.keys(guilds).map((key) => {
    const saved = member.standing?.[key];
    const points = int(saved?.points, 0, ITEM_LIMIT);
    return [key, { points, claimed: int(saved?.claimed, 0, rankFor(points)) }];
  }));
  const stock = {};
  for (const zone of Object.keys(zones)) {
    for (const item of Object.keys(marketStock)) {
      const key = zone + '-' + item;
      const saved = input?.stock?.[key];
      if (saved) stock[key] = { until: safeTime(saved.until), bought: int(saved.bought, 0, stockLimits[item]) };
    }
  }
  const ids = new Set();
  const lots = [];
  for (const old of Array.isArray(input?.lots) ? input.lots : []) {
    if (!old || !idOf(auctionItems, old.item) || !['house', 'player'].includes(old.owner)) continue;
    if (lots.filter((lot) => lot.owner === old.owner).length >= (old.owner === 'house' ? houseOffers.length : playerLotLimit)) continue;
    if (typeof old.id !== 'string' || !/^(?:house|lot)-\d{1,12}$/.test(old.id) || ids.has(old.id)) continue;
    const opening = int(old.opening, 1, 500_000);
    const buyout = int(old.buyout, opening + 1, 999_999);
    const bidder = old.bidder === 'npc' || (old.bidder === 'you' && old.owner === 'house') ? old.bidder : null;
    lots.push({
      id: old.id, owner: old.owner, item: old.item, quantity: int(old.quantity, 1, 10), opening, buyout,
      bid: bidder ? int(old.bid, opening, buyout - 1) : 0, bidder,
      closesAt: safeTime(old.closesAt), interestAt: safeTime(old.interestAt), npcChecked: Boolean(old.npcChecked),
      rival: int(old.rival, 0, buyout), seller: old.owner === 'player' ? '' : (houseOffers.find((offer) => offer.item === old.item)?.seller ?? 'Lantern trader'),
    });
    ids.add(old.id);
  }
  const deliveries = [];
  for (const old of Array.isArray(input?.deliveries) ? input.deliveries : []) {
    if (!old || !idOf(deliverySubjects, old.kind) || typeof old.id !== 'string' || !/^mail-\d{1,12}$/.test(old.id) || ids.has(old.id)) continue;
    const item = idOf(items, old.item) ? old.item : null;
    const ash = int(old.ash, 0, ASH_LIMIT);
    const quantity = item ? int(old.quantity, 0, ASH_LIMIT) : 0;
    if (!ash && !quantity) continue;
    ids.add(old.id);
    deliveries.push({ id: old.id, kind: old.kind, ash, quantity, item });
  }
  const sequence = Math.max(int(input?.sequence, 0, 999_999_999_999), ...[...ids].map((id) => Number(id.split('-')[1])));
  return { guild: { active, charter, standing }, stock, lots, deliveries, sequence, vault: int(input?.vault, 0, ASH_LIMIT) };
}

export function rankFor(points) {
  return guildRanks.findLastIndex((rank) => points >= rank.at);
}

export function guildName(economy, id) {
  return id === 'charter' && economy.guild.charter ? economy.guild.charter : guilds[id]?.name;
}

export function guildRank(economy) {
  const id = economy.guild.active;
  return id ? rankFor(economy.guild.standing[id].points) : 0;
}

export function guildDiscount(economy) {
  const rank = guildRank(economy);
  return economy.guild.active === 'caravan' ? rank * 0.03 : rank * 0.01;
}

export function earnStanding(state, event) {
  const { active, standing } = state.economy.guild;
  if (!active) return;
  const base = { win: 1, boss: 3, delve: 3, contract: 5, craft: 1, trade: 0, donation: 5 }[event] ?? 0;
  const specialties = { watch: { win: 1, boss: 2 }, caravan: { trade: 1 }, forge: { craft: 2, delve: 2 }, charter: { contract: 2 } };
  standing[active].points = Math.min(ITEM_LIMIT, standing[active].points + base + (specialties[active][event] ?? 0));
}

export function chooseGuild(state, id, name) {
  const member = state.economy.guild;
  if (id === 'leave') {
    if (!member.active) return false;
    member.active = null;
    return true;
  }
  if (!idOf(guilds, id) || member.active === id) return false;
  if (id === 'charter' && !member.charter) {
    const charter = localName(name);
    if (charter.length < 2 || state.ash < charterCost) return false;
    state.ash -= charterCost;
    member.charter = charter;
  }
  member.active = id;
  return true;
}

export function donateGuild(state) {
  if (!state.economy.guild.active || (state.inventory.leaf ?? 0) < 3) return false;
  if (state.economy.guild.standing[state.economy.guild.active].points >= ITEM_LIMIT) return false;
  state.inventory.leaf -= 3;
  earnStanding(state, 'donation');
  return true;
}

export function claimGuildRank(state) {
  const economy = state.economy;
  const position = economy.guild.standing[economy.guild.active];
  if (!position || position.claimed >= rankFor(position.points)) return false;
  position.claimed += 1;
  deliver(economy, 'reward', guildRanks[position.claimed].reward);
  return true;
}

export function marketRemaining(economy, zone, item, now) {
  const stock = economy.stock[zone + '-' + item];
  return stockLimits[item] - (stock?.until > now ? stock.bought : 0);
}

export function recordMarketPurchase(economy, zone, item, quantity, now) {
  const key = zone + '-' + item;
  const stock = economy.stock[key];
  economy.stock[key] = stock?.until > now ? { ...stock, bought: stock.bought + quantity }
    : { until: now + restockTime, bought: quantity };
}

export function nextBid(lot) {
  return lot.bid ? lot.bid + Math.max(1, Math.ceil(lot.opening / 10)) : lot.opening;
}

function deliver(economy, kind, { ash = 0, item = null, quantity = 0 }) {
  const existing = economy.deliveries.find((mail) => mail.kind === kind && mail.item === item
    && mail.ash + ash <= ASH_LIMIT && mail.quantity + quantity <= ASH_LIMIT);
  if (existing) {
    existing.ash += ash;
    existing.quantity += quantity;
  } else {
    economy.deliveries.push({ id: 'mail-' + ++economy.sequence, kind, ash, item, quantity });
  }
}

function sendStock(economy, kind, lot) {
  deliver(economy, kind, { item: lot.item, quantity: lot.quantity });
}

export function deliveryTitle(mail) { return deliverySubjects[mail.kind]; }

export function sendOverflow(economy, item, quantity) {
  deliver(economy, 'overflow', { item, quantity });
}

export function claimDelivery(state, id) {
  const messages = state.economy.deliveries;
  const index = messages.findIndex((mail) => mail.id === id);
  if (index < 0) return false;
  const mail = messages[index];
  const cash = Math.min(mail.ash, ASH_LIMIT - state.ash);
  const count = mail.item ? Math.min(mail.quantity, itemRoom(state, mail.item)) : 0;
  if (!cash && !count) return false;
  state.ash += cash;
  if (count) state.inventory[mail.item] = (state.inventory[mail.item] ?? 0) + count;
  mail.ash -= cash;
  mail.quantity -= count;
  if (!mail.ash && !mail.quantity) messages.splice(index, 1);
  return true;
}

export function moveVault(state, direction, amount) {
  if (!['deposit', 'withdraw'].includes(direction)) return false;
  const deposit = direction === 'deposit';
  const source = deposit ? state.ash : state.economy.vault;
  const room = ASH_LIMIT - (deposit ? state.economy.vault : state.ash);
  const quantity = amount === 'all' ? source : amount;
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > source || quantity > room) return false;
  state.ash += deposit ? -quantity : quantity;
  state.economy.vault += deposit ? quantity : -quantity;
  return true;
}

export function listHouseOffers(economy, now) {
  if (economy.lots.some((lot) => lot.owner === 'house')) return false;
  houseOffers.forEach((offer, index) => {
    const duration = auctionTime + index * 15_000;
    economy.lots.push({
      ...offer, id: 'house-' + ++economy.sequence, owner: 'house', bid: 0, bidder: null,
      closesAt: now + duration, interestAt: now + duration - 12_000, npcChecked: false,
    });
  });
  return true;
}

function removeLot(economy, lot) { economy.lots.splice(economy.lots.indexOf(lot), 1); }

export function settleAuctions(economy, now) {
  let changed = false;
  for (const lot of [...economy.lots]) {
    if (!lot.npcChecked && now >= lot.interestAt) {
      lot.npcChecked = true;
      changed = true;
      if (lot.owner === 'house') {
        const offer = nextBid(lot);
        if (offer <= lot.rival && offer < lot.buyout) {
          if (lot.bidder === 'you') deliver(economy, 'outbid', { ash: lot.bid });
          lot.bid = offer;
          lot.bidder = 'npc';
        }
      } else if (lot.buyout <= lot.rival) {
        deliver(economy, 'sold', { ash: saleProceeds(lot.buyout) });
        removeLot(economy, lot);
        continue;
      } else if (lot.opening <= lot.rival) {
        lot.bid = lot.opening;
        lot.bidder = 'npc';
      }
    }
    if (now < lot.closesAt) continue;
    if (lot.owner === 'house' && lot.bidder === 'you') sendStock(economy, 'win', lot);
    if (lot.owner === 'player') {
      if (lot.bidder === 'npc') deliver(economy, 'sold', { ash: saleProceeds(lot.bid) });
      else sendStock(economy, 'returned', lot);
    }
    removeLot(economy, lot);
    changed = true;
  }
  return changed;
}

export function tradeAuction(state, id, buyout, now) {
  const economy = state.economy;
  const lot = economy.lots.find((entry) => entry.id === id && entry.owner === 'house');
  if (!lot || lot.closesAt <= now) return false;
  const price = buyout ? lot.buyout : nextBid(lot);
  const held = lot.bidder === 'you' ? lot.bid : 0;
  if ((!buyout && (lot.bidder === 'you' || price >= lot.buyout)) || state.ash < price - held) return false;
  state.ash -= price - held;
  if (buyout) {
    sendStock(economy, 'buyout', lot);
    removeLot(economy, lot);
  } else {
    lot.bid = price;
    lot.bidder = 'you';
  }
  return true;
}

export function saleProceeds(amount) { return Math.max(0, amount - Math.ceil(amount * 0.05)); }

export function postAuction(state, item, quantity, opening, now) {
  const economy = state.economy;
  if (!idOf(auctionItems, item) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10
    || !Number.isSafeInteger(opening) || opening < 2 || opening > 500_000 || (state.inventory[item] ?? 0) < quantity
    || economy.lots.filter((lot) => lot.owner === 'player').length >= playerLotLimit) return false;
  const buyout = Math.ceil(opening * 1.25);
  state.inventory[item] -= quantity;
  economy.lots.push({
    id: 'lot-' + ++economy.sequence, owner: 'player', item, quantity, opening, buyout,
    rival: Math.ceil(auctionItems[item] * quantity * 1.05), bidder: null, bid: 0, npcChecked: false,
    closesAt: now + auctionTime, interestAt: now + 20_000, seller: '',
  });
  return true;
}

export function cancelAuction(economy, id, now) {
  const lot = economy.lots.find((entry) => entry.id === id && entry.owner === 'player');
  if (!lot || lot.bidder || lot.closesAt <= now) return false;
  sendStock(economy, 'canceled', lot);
  removeLot(economy, lot);
  return true;
}
