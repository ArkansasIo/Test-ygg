import { classes, gearArt, races } from './character.js';
import { arenaRank, atlas, environmentFor, localRealms, rivals } from './adventure.js';
import { acts, quests, sideQuests } from './chronicle.js';
import { ASH_LIMIT, auctionItems, deliveryTitle, guildName, guildRank, guildRanks, guilds, nextBid } from './economy.js';
import { earnedHonors, expeditionFoe, expeditions, honors } from './expeditions.js';
import { hunts } from './hunts.js';
import { backpacks, fieldSupplies, itemRoom, packCount, transferCount } from './inventory.js';
import { discoveryBonus, dropTable } from './loot.js';
import { languages, translate as t } from './localization.js';
import { bossRelics, companions, endings, foes, gear, intents, items, oaths, recipes, sets, slots, spells, stats, zones } from './rpg-content.js';
import { MAX_LEVEL, MAX_RANK, MAX_UPGRADE, activeWeaponArt, bestAction, build, canAct, combatActions, costs, currentIntent, difficulties, fitsSlot, foeFor, levelCost, meets, ranksMaxed, upgradeCost } from './rpg.js';
import { tracks } from './soundtrack.js';
import { reference } from './reference.js';
import { MAX_QUALITY, jobRank, masterworkCost, professions, qualityBonuses, sockets, temperCost, tempers } from './professions.js';
import { releases } from './releases.js';
import { engine } from './runtime.js';
import { masteryRecord, specializations } from './skill-core.js';
import { canLearnTalent, talentSummary, talentTree } from './talent-system.js';
import { effects, pathPerks } from './status-effects.js';
import { MAX_WORLD_TIER, capstoneLevel, rarities, tierScale } from './world-tiers.js';
import { abilities, abilityScore, challenges, enemyArmorClass, maxHitDice, modifier, naturalLabel, playerArmorClass,
  proficiency, ruleModes, skillBonus, skills, trained } from './rules.js';

export const VERSION = releases[0].version;
export const BUILD = 'Shattered Realms';
export const amountText = (number) => number.toLocaleString('en-US');
const text = (value) => String(value).replace(/[&<>"']/g, (symbol) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[symbol]));
const titleCase = (name) => name[0].toUpperCase() + name.slice(1);

function button(label, action, id, disabled = false, style = '') {
  return `<button type="button" class="detail-action ${style}" id="${id ?? action}" data-action="${action}"${disabled ? ' disabled' : ''}>${text(t(label))}</button>`;
}
const value = (content) => `<span class="detail-value">${text(content)}</span>`;
const note = (content) => `<p>${text(content)}</p>`;
const list = (rows) => `<ul class="detail-list">${rows.join('')}</ul>`;
const row = (name, description, buttons = '') => `<li><span><strong>${text(t(name))}</strong>${description ? `<small>${text(t(description))}</small>` : ''}</span>${buttons}</li>`;
const panel = (...controls) => `<div class="action-row">${controls.join('')}</div>`;
const go = (label, id, style = '') => button(label, 'view:' + id, 'open-' + id, false, style);
const status = (body = '') => `<div class="view-message" role="status">${text(body)}</div>`;
const subpanel = (title, content) => `<section class="detail-subpanel"><h3>${text(title)}</h3>${content}</section>`;
const storyMessage = (line) => `<div class="story-message"><strong>${text(t('Narrator'))}</strong><p lang="en" dir="ltr">${text(line)}</p></div>`;
const narrationStatus = '<p class="voice-status" role="status"></p>';

const titles = {
  journey: 'Venture Forth', battle: 'Encounter', story: 'The Chronicle', ending: 'Fate of the Bells',
  profile: 'The Unnamed', stats: 'Stats & Attributes', progression: 'Leveling & Progression', classes: 'Oaths & Specializations',
  equipment: 'Equipment & Armaments', sets: 'Armor Sets', skills: 'Skills & Incantations', effects: 'Status Effects',
  inventory: 'Inventory', backpack: 'Backpack', 'field-bag': 'Field Bag', 'item-vault': 'Item Vault', 'gear-vault': 'Equipment Vault',
  travel: 'Regions & Travel', shrine: 'Lantern Shrine', journal: 'Quest Journal', lore: 'World Lore',
  'combat-guide': 'Combat Overview', contracts: 'Guild Contracts', party: 'Guild & Companions', merchant: 'Lantern Market',
  recipes: 'Crafting Recipes', materials: 'Materials', forge: 'Weapon Reinforcement',
  difficulty: 'Difficulty', 'save-settings': 'Save Settings', soundtrack: 'Soundtrack', options: 'Options',
  credits: 'Development Credits', 'new-game': 'New Game', about: 'About', version: 'Build & Version',
  gameplay: 'Gameplay Settings', display: 'Display & Accessibility', finder: 'Dungeon Finder', honor: 'Ranks & Titles',
  reference: 'Elden Ring Name Index',
  bestiary: 'Bestiary', 'loot-table': 'Encounter Dossier', 'model-view': 'Creature Model', loadouts: 'Equipment Loadouts',
  controls: 'Controls', 'reset-settings': 'Restore Settings', 'sound-effects': 'Sound Effects', narration: 'Story Narration',
  acts: 'Story Acts', 'side-quests': 'Side Quests', chapter: 'Chapters', 'field-log': 'Field Log',
  guild: 'Guild Hall', charter: 'Guild Charter', auction: 'Auction House', mail: 'Courier Mail', vault: 'Ash Vault',
  rules: 'D20 Rules', challenge: 'Field Skill Check', engine: 'Engine Systems', 'skill-core': 'Skill Core',
  world: 'Open World', 'pve': 'PvE Expeditions', arena: 'PvP Practice Arena',
  'save-slots': 'Save Slots', updates: 'Updates & Patch Notes',
  language: 'Language', atlas: 'World Atlas', 'atlas-place': 'Destination', hunts: 'Creature Hunts', realms: 'Local Realms',
  professions: 'Professions', job: 'Profession', gathering: 'Gathering', temper: 'Tempering', masterwork: 'Masterworking',
  sockets: 'Gems & Runes', subclasses: 'Class Talent Trees', tiers: 'World Tiers',
};

function levelSummary(state) {
  const next = state.level === MAX_LEVEL ? 'Maximum level reached' : `Next level costs ${amountText(levelCost(state.level))} Ash`;
  return `<div class="sheet-line"><strong>Level ${state.level} / ${MAX_LEVEL}</strong>${value(amountText(state.ash) + ' Ash')}</div>${note(next)}`;
}

function talentTreeMarkup(state, unavailable) {
  const paths = talentTree(state.identity.origin);
  const points = talentSummary(state);
  const specializations = paths.map((path) => button(
    state.subclass === path.branch ? 'Active specialization' : path.name,
    'subclass:' + path.branch,
    'talent-spec-' + path.branch,
    unavailable || state.level < 5 || state.subclass === path.branch,
    state.subclass === path.branch ? 'primary' : '',
  ));
  const branches = paths.map((path) => {
    const active = state.subclass === path.branch;
    const nodes = path.nodes.map((node) => {
      const learned = state.talents.includes(node.id);
      const available = canLearnTalent(state, path.branch, node.tier);
      const status = learned ? 'Learned' : available ? 'Available' : state.level < node.level ? 'Level locked' : node.tier > 0 && !state.talents.includes(`${path.branch}-${node.tier - 1}`) ? 'Prior node locked' : 'No point';
      const label = `${node.name}. Level ${node.level}. ${node.effect} ${status}.`;
      return `<li><button type="button" class="talent-node ${learned ? 'learned' : available ? 'available' : 'locked'}" id="talent-${path.branch}-${node.tier}" data-action="talent:${path.branch}-${node.tier}" aria-label="${text(t(label))}"${learned || !available || unavailable ? ' disabled' : ''}>
        <span class="talent-node-level">${text(t('Lv ' + node.level))}</span><strong>${text(t(node.name))}</strong><small>${text(t(node.effect))}</small><span class="talent-node-status">${text(t(status))}</span>
      </button></li>`;
    }).join('');
    return `<section class="talent-lane${active ? ' is-active' : ''}" aria-label="${text(t(path.name + ' talent branch'))}">
      <h3>${text(t(path.name))}</h3><p>${text(t(pathPerks[path.perk].detail))}</p><ol class="talent-node-list">${nodes}</ol>
    </section>`;
  }).join('');
  return `<div class="talent-overview"><div><strong>${text(t('Talent points'))}</strong><span>${points.available} available · ${points.spent} spent · ${points.earned} earned</span></div><small>${text(t('Earn one point every 30 levels. Nodes unlock through level 720.'))}</small></div>
    <div class="talent-specializations" aria-label="${text(t('Choose a specialization'))}">${specializations.join('')}</div>
    <div class="talent-tree" aria-label="${text(t(classes[state.identity.origin].name + ' talent tree'))}">${branches}</div>`;
}

function kitDescription(part, level = 0) {
  if (part.set) return `${sets[part.set].name} · ${part.armor} armor · ${part.poise} poise · ${part.weight} wt`;
  if (part.damage) return `${part.kind} · ${part.damage + level * 4} base ${part.element} damage · ${titleCase(part.scale)} scaling · ${part.stamina} Stamina · ${part.weight} wt`;
  if (part.block) return `${part.kind} · ${Math.round(part.block * 100)}% block · ${part.weight} wt`;
  if (part.armor) return `${part.kind} · ${part.armor} armor · ${part.poise} poise · ${part.weight} wt`;
  return part.art ?? part.kind;
}

function regionHeader(zone, extra = '') {
  return `<div class="zone-scene scene-${zone.image}"><div><span>${text(zone.biome)}</span><strong>${text(zone.name)}</strong>${extra}</div></div>`;
}

const systemBanner = (index) => `<div class="system-banner system-cell-${index}" aria-hidden="true"></div>`;
const knownFoes = Object.entries(foes);
const foeTile = (index, variant = '') => index < 0 ? '' : `<span class="foe-tile foe-cell-${index} ${variant}" aria-hidden="true"></span>`;
const huntTile = (foe, variant = '') => `<span class="hunt-tile ${variant}" aria-hidden="true"
  style="--hunt-art:var(--hunt-${foe.zone},var(--foe-art));--hunt-x:${foe.index % 5 * 25}%;--hunt-y:${foe.index < 5 ? 0 : 100}%;--hunt-hue:${foe.hue}deg"></span>`;
const tradeNavigation = (id) => panel(...[['Market', 'merchant'], ['Auctions', 'auction'], ['Mail', 'mail'], ['Vault', 'vault']]
  .filter(([, key]) => key !== id).map(([name, key]) => go(name, key)));
const packNavigation = (id) => panel(...[['Inventory', 'inventory'], ['Backpack', 'backpack'], ['Field Bag', 'field-bag'], ['Item Vault', 'item-vault']]
  .filter(([, key]) => key !== id).map(([name, key]) => go(name, key)));
const signed = (amount) => amount >= 0 ? '+' + amount : String(amount);
export const modelPaths = { bramble: 'assets/bramble-hound.glb', bellkeeper: 'assets/hollow-bellkeeper.glb', king: 'assets/unwritten-king.glb' };

function fightButton(action, state, keyboard, suggested = false) {
  let [label, code] = combatActions[action];
  const charge = costs(state)[action];
  let sub = charge?.[0] === 'stamina' ? `${charge[1]} STA` : charge?.[0] === 'focus' ? `${charge[1]} FP` : '';
  if (action === 'heal') sub = `×${state.vitals.heal}`;
  if (action === 'focus') sub = `×${state.vitals.blue}`;
  if (action.startsWith('pouch-')) {
    const id = state.storage.field[Number(action.slice(-1)) - 1];
    if (id) {
      label = items[id].name;
      sub = `×${state.inventory[id] ?? 0}`;
    } else {
      sub = 'Unassigned';
    }
  }
  if (keyboard) sub = `${code.slice(-1)} · ${sub || '—'}`;
  return `<button type="button" class="detail-action fight-action${suggested ? ' is-suggested' : ''}" id="fight-${action}" data-fight="${action}" aria-label="${label}"${suggested ? ' aria-description="Suggested move for this enemy turn"' : ''}${canAct(state, action) ? '' : ' disabled'}><span>${label}</span><small>${suggested ? 'Suggested · ' : ''}${sub}</small></button>`;
}

export function renderView(id, context) {
  const { game, settings, ui, audio, voice } = context;
  const listen = (key) => button('Listen', 'narrate:' + key, 'listen-' + key, !settings.narration || !voice.supported);
  const stopVoice = () => panel(button('Stop Narration', 'stop-narration', 'stop-narration', true)) + narrationStatus;
  const s = game.state;
  const b = build(s);
  const v = s.vitals;
  const zone = zones[s.region];
  const inFight = game.fighting();
  const unavailable = !game.canPrepare();
  let body;

  switch (id) {
    case 'journey': {
      const bossCleared = s.cleared.includes(zone.boss);
      const fightStart = s.battle ? go('Resume encounter', 'battle', 'primary') : list([
        row(foes[zone.enemy].name, 'Patrol enemy · repeatable', button('Attack', 'begin:' + zone.enemy, 'begin-patrol', false, 'primary')),
        row(foes[zone.boss].name, 'Arc boss · unlocks story progress', button(bossCleared ? 'Defeated' : 'Challenge', 'begin:' + zone.boss, 'begin-boss', bossCleared)),
      ]);
      const tracked = s.trackedQuest && quests[s.trackedQuest];
      body = regionHeader(zone) + `<p class="quest-hook">${text(zone.hook)}</p>` + fightStart
        + (s.region === 'crown' && s.ending ? button('Enter Trial · Rank ' + (s.trial + 1), 'begin:trial', 'begin-trial', Boolean(s.battle)) : '')
        + (s.cleared.includes('king') && !s.ending ? go('Decide the fate of the bells', 'ending', 'primary') : '')
        + panel(go('Regional Map', 'travel'), button(s.found.includes(s.region) ? 'Already searched' : zone.search,
          'forage', 'forage', unavailable || s.found.includes(s.region)))
        + panel(go('Quest Journal', 'journal'), go('Dungeon Finder', 'finder'), go('Skill Check', 'challenge'))
        + (tracked ? list([row('Tracked quest', tracked.objective, button('Read', 'read-quest:' + tracked.id, 'read-tracked'))]) : '')
        + list([row('Terrain', zone.terrain), row('Hazards', zone.hazards), row(zone.npc, '“' + zone.quote + '”')])
        + go('Rest at ' + zone.site, 'shrine');
      break;
    }
    case 'battle': {
      if (!s.battle) { body = note('Choose a patrol or a boss at the current site.') + go('Venture Forth', 'journey'); break; }
      const foe = foeFor(s);
      const battle = s.battle;
      const instance = s.activity && expeditions[s.activity.id];
      const intention = currentIntent(s);
      const suggestedAction = intention ? bestAction(s) : null;
      const art = activeWeaponArt(s);
      const duel = game.inArena();
      const hunt = hunts[battle.id];
      const log = battle.log.slice(-2).map((line) => `<div>${text(line)}</div>`).join('');
      const d20 = battle.mode === 'd20' ? ` · Enemy AC ${enemyArmorClass(battle, foe)}` : '';
      body = `<div class="battle-scene scene-${zone.image}">
        ${hunt ? huntTile(hunt, 'battle-portrait') : foeTile(knownFoes.findIndex(([key]) => key === battle.id), 'battle-portrait')}
        <div class="enemy-name">${text(foe.name)}</div>
        <div class="enemy-health" role="meter" aria-label="Enemy Health" aria-valuemin="0" aria-valuemax="${battle.max}" aria-valuenow="${battle.hp}"><span style="width:${battle.hp / battle.max * 100}%"></span></div>
        <div class="enemy-numbers">${battle.hp} / ${battle.max} HP${d20} ${foe.boss && battle.hp * 2 <= battle.max && battle.hp ? ' · Phase II' : ''} ${instance ? ' · Stage ' + s.activity.floor + '/' + instance.floors : ''}</div>
      </div>
      <div class="fight-vitals"><span>HP <b>${v.health}/${b.health}</b></span><span>FP <b>${v.focus}/${b.focus}</b></span><span>STA <b>${v.stamina}/${b.stamina}</b></span></div>
      ${intention ? `<div class="intent"><strong>Turn ${battle.turn + 1} · ${intents[intention].name}</strong><small>${intents[intention].detail}${battle.blight ? ' · Blight ' + battle.blight + '%' : ''}</small>
      <small>Weak to ${foe.weakness}${foe.resist ? ' · Resists ' + foe.resist : ''} · Art: ${art.name}</small>
      <small class="intent-suggestion">Suggested move · ${text(combatActions[suggestedAction]?.[0] ?? 'Wait')}</small></div>` : `<div class="intent"><strong>${battle.outcome === 'victory' ? 'Victory' : 'Fallen'}</strong></div>`}
      <div class="battle-log" aria-live="polite">${log || '<div>Read the enemy’s intent before acting.</div>'}</div>`;
      if (battle.outcome) {
        const moreStages = battle.outcome === 'victory' && instance && s.activity.floor < instance.floors;
        const reward = battle.rewards;
        let rewardDetails = '';
        if (reward) {
          const loot = [...Object.entries(reward.loot).map(([key, n]) => `${n} × ${items[key].name}`),
            ...reward.gear.map((key) => gear[key].name)];
          body += list([row('Battle rewards', loot.join(' · '), value('+' + amountText(reward.ash) + ' Ash')),
            row(zone.name + ' renown', '+ ' + reward.renown + ' from this battle', value(s.renown[s.region] ?? 0))]);
          rewardDetails += list([row('Loot rarity', `Tier ${reward.rarity} / ${MAX_WORLD_TIER}`, value(rarities[reward.rarity - 1]))]);
          const bonus = Object.entries(reward.bonus).map(([key, count]) => `${count} × ${items[key].name}`);
          const mailed = Object.entries(reward.mailed).map(([key, count]) => `${count} × ${items[key].name}`);
          if (reward.mastery) rewardDetails += list([row('Weapon mastery', b.weapon.name, value('+' + reward.mastery + ' XP'))]);
          if (bonus.length) rewardDetails += list([row('Bonus drops', bonus.join(' · '))]);
          if (mailed.length) rewardDetails += list([row('Sent to Courier Mail', mailed.join(' · '), go('Open Mail', 'mail'))]);
        }
        body += panel(moreStages ? button('Next Stage', 'next-stage', 'next-stage', false, 'primary') : '',
          button(duel ? 'Return to Arena' : battle.outcome === 'defeat' ? 'Return to Shrine' : moreStages ? 'Leave Instance' : 'Continue', 'leave', 'leave-fight', false, moreStages ? '' : 'primary'),
          battle.outcome === 'victory' && !instance && !duel ? go('Quest Journal', 'journal') : '',
          game.canSkin() ? button('Skin', 'gather:skinning', 'skin-defeated') : '');
        if (battle.outcome === 'victory' && battle.id === 'capstone') body += go('World Tiers', 'tiers');
        if (battle.outcome === 'victory' && !instance && !foe.boss && !duel) body += button('Patrol Again', (hunt ? 'hunt:' : 'begin:') + battle.id, 'repeat-patrol');
        if (moreStages) body += button(`Short Rest · ${s.rules.hitDice} dice`, 'short-rest', 'stage-rest',
          !s.rules.hitDice || v.health >= b.health && v.stamina >= b.stamina);
        body += rewardDetails;
      } else {
        body += `<div class="fight-actions">${Object.keys(combatActions).filter((action) => !action.startsWith('pouch-')).map((action) => fightButton(action, s, settings.hotkeys && ui.keyboard, action === suggestedAction)).join('')}</div>`
          + panel(button(ui.auto ? 'Auto-Battle On' : 'Auto-Battle Off', 'auto', 'auto-battle', false, ui.auto ? 'primary' : ''),
            button(duel ? 'Forfeit' : 'Retreat', 'leave', 'leave-fight'))
          + (!duel ? subpanel('Field Bag', `<div class="fight-actions field-actions">${['pouch-1', 'pouch-2'].map((action) => fightButton(action, s, settings.hotkeys && ui.keyboard)).join('')}</div>`) : '');
        const active = Object.entries(battle.effects);
        if (active.length) body += subpanel('Active Effects', list(active.map(([key, turns]) =>
          row(effects[key].name, effects[key].type + ' · ' + effects[key].detail, value(turns + ' turns')))));
      }
      break;
    }
    case 'profile':
      body = levelSummary(s) + list([
        row(races[s.identity.race].name + ' · ' + classes[s.identity.origin].name, honors[s.title]),
        row('Current region', zone.name + ' · ' + zone.site), row('Oath', oaths[s.oath].name),
        row('Health / Focus / Stamina', `${v.health}/${b.health} · ${v.focus}/${b.focus} · ${v.stamina}/${b.stamina}`),
        row('Equip load', `${b.load} / ${b.capacity} · ${b.weight}`),
      ]) + panel(go('Level Up', 'progression', 'primary'), go('Equipment', 'equipment')) + panel(go('Save & Title', 'save-settings'), go('Ranks & Titles', 'honor'));
      break;
    case 'stats':
      body = levelSummary(s) + subpanel('Attributes', list(Object.entries(stats).map(([key, [name, purpose]]) => row(name, purpose, value(s.ranks[key])))))
        + subpanel('Combat Substats', list([
          row('Vital pools', 'Maximum Health / Focus / Stamina', value(`${b.health} / ${b.focus} / ${b.stamina}`)),
          row('Armor and Poise', 'Reduce incoming damage and stagger impact', value(`${b.armor} / ${b.poise}`)),
          row('Guard', 'Damage blocked when guarding', value(Math.round(b.guard * 100) + '%')),
          row('Stamina recovery', 'Recovered after each normal turn', value('+' + b.recover)),
          row('Dodge', 'Stamina per dodge', value(b.dodge)),
          row('Item Discovery', 'Added to bonus drop chances', value('+' + discoveryBonus(s.ranks.arcane) + ' pts')),
          row('Ash earned', 'Bonus from Arcane and equipped gear', value('+' + Math.round(b.ashBonus * 100) + '%')),
        ]))
        + panel(go('Level Up', 'progression', 'primary'), go('D20 Rules', 'rules'));
      break;
    case 'progression': {
      const blocked = unavailable || s.level === MAX_LEVEL || s.ash < levelCost(s.level);
      body = levelSummary(s) + panel(...[1, 10, 720].map((units) => button(
        units === 720 ? 'Max affordable' : '×' + units, 'batch:' + units, 'batch-' + units, false, ui.batch === units ? 'primary' : ''
      ))) + list(Object.entries(stats).map(([key, [name, purpose]]) => row(name,
        purpose, button(`${s.ranks[key]} → ${s.ranks[key] === MAX_RANK ? 'MAX' : '+' + ui.batchLabel}`, 'rank:' + key, 'rank-' + key, blocked || s.ranks[key] >= MAX_RANK))));
      if (s.level < MAX_LEVEL && ranksMaxed(s)) body = list([row('Ascension', 'Gain one Health per level after all attributes reach 99.',
        button('Ascend', 'rank:ascension', 'rank-ascension', blocked, 'primary'))]) + body;
      break;
    }
    case 'classes':
      body = note('Choose an oath at a safe site. You can change it between fights.') + list(Object.entries(oaths).map(([key, oath]) =>
        row(oath.name, oath.detail, button(s.oath === key ? 'Active' : 'Swear', 'oath:' + key, 'oath-' + key, unavailable || s.oath === key))))
        + go('Talent Trees', 'subclasses');
      break;
    case 'subclasses':
      body = subpanel(classes[s.identity.origin].name,
        note('Choose one of three specializations from level 5. Earn one talent point every 30 levels, then invest it in a connected node. Only talents in your active specialization grant bonuses.')
        + talentTreeMarkup(s, unavailable));
      break;
    case 'equipment': {
      const category = ui.gearSlot;
      const group = s.owned.filter((key) => !s.storage.gear.includes(key) && fitsSlot(gear[key], category));
      const pictured = category === 'weapon' ? gearArt[s.equipment.weapon] : ['head', 'chest', 'hands', 'legs'].includes(category) && s.equipment[category]?.startsWith('reed-') ? 5 : undefined;
      body = `<div class="sheet-line"><strong>${b.weight} load</strong>${value(`${b.load}/${b.capacity} · ${b.armor} armor · ${b.poise} poise`)}
        ${pictured !== undefined ? `<span class="gear-tile tiny-gear gear-cell-${pictured}" aria-hidden="true"></span>` : ''}</div>`
        + `<div class="slot-grid equipment-slots">${Object.entries(slots).map(([slot, name]) => button(name, 'slot:' + slot, 'slot-' + slot, false, slot === category ? 'primary' : '')).join('')}</div>`
        + (group.length ? list(group.map((key) => {
          const part = gear[key];
          const grade = s.upgrades[key] ?? 0;
          const requirement = !meets(s, part) ? ` · Requires ${part.requirement} ${titleCase(part.scale)}` : '';
          const equipped = s.equipment[category] === key;
          const removable = equipped && category !== 'weapon';
          const control = removable ? button('Unequip', 'unequip:' + category, 'unequip-' + category, unavailable) :
            button(equipped ? 'Equipped' : 'Equip', 'equip:' + key + '@' + category, 'equip-' + key, unavailable || equipped || Boolean(requirement));
          return row(part.name + (grade ? ' +' + grade : ''), kitDescription(part, grade) + requirement,
            control);
        })) : note('No gear collected for this slot.'))
        + panel(go('Armor Sets', 'sets'), go('Reinforce Weapon', 'forge'), go('Loadouts', 'loadouts'), go('Equipment Vault', 'gear-vault'));
      break;
    }
    case 'loadouts':
      body = note('Save a complete equipment, spell, and oath setup at a safe site.')
        + list(s.presets.map((entry, index) => row('Loadout ' + (index + 1), entry ? gear[entry.equipment.weapon].name + ' · ' + spells[entry.spell].name : 'Empty',
          `<div class="paired-actions">${button(entry ? 'Overwrite' : 'Save', 'preset-save:' + index, 'preset-save-' + index, unavailable)}
          ${button('Apply', 'preset-apply:' + index, 'preset-apply-' + index, unavailable || !entry ||
            Object.values(entry.equipment).some((key) => s.storage.gear.includes(key)))}</div>`)))
        + go('Equipment', 'equipment');
      break;
    case 'sets':
      body = list(Object.entries(sets).map(([key, set]) => row(set.name,
        `2 pieces · ${set.pair}. 4 pieces · ${set.full}`, value(`${b.counts[key] ?? 0}/4`)))) + go('Equipment', 'equipment');
      break;
    case 'skills': {
      const art = activeWeaponArt(s);
      body = list([row(art.name, `Weapon Art · ${art.cost} FP · ${art.detail}`, go('Skill Core', 'skill-core'))])
        + list(Object.entries(spells).map(([key, spell]) => row(spell.name,
        `${spell.cost} FP · ${spell.element} · ${spell.description}${spell.requirement ? ' Requires ' + spell.requirement + ' ' + titleCase(spell.scale) + '.' : ''}`,
        button(!s.spells.includes(key) ? 'Undiscovered' : s.spell === key ? 'Attuned' : 'Attune', 'attune:' + key, 'attune-' + key,
          unavailable || !s.spells.includes(key) || s.spell === key || !meets(s, spell)))));
      break;
    }
    case 'skill-core': {
      const mastery = masteryRecord(s.skillCore[s.equipment.weapon]);
      const art = activeWeaponArt(s);
      body = subpanel(b.weapon.name, list([
        row(art.name, `${art.cost} FP · ${art.poise} poise damage`),
        row('Mastery Rank ' + mastery.rank, mastery.next ? `${mastery.xp}/${mastery.next} XP to next rank` : 'Maximum mastery'),
        row('Specialization Points', 'Earn mastery by defeating PvE foes with this weapon equipped.', value(`${mastery.points - mastery.spent} available`)),
      ])) + subpanel('Weapon Art Specializations', list(Object.entries(specializations).map(([key, trait]) => {
        const enabled = mastery.active.includes(key);
        return row(trait.name, `${trait.detail} · ${trait.cost} point${trait.cost === 1 ? '' : 's'}`,
          button(enabled ? 'Remove' : 'Equip', 'specialize:' + key, 'specialize-' + key, unavailable || !enabled && mastery.spent + trait.cost > mastery.points));
      })));
      break;
    }
    case 'inventory':
      body = list([
        row('Backpack', `${packCount(s)} / ${backpacks[s.storage.tier].capacity} units carried`, go('Open', 'backpack')),
        row('Field Bag', 'Two quick slots for consumables in battle.', go('Open', 'field-bag')),
        row('Item Vault', 'Store and withdraw supplies and crafting materials.', go('Open', 'item-vault')),
        row('Equipment Vault', `${s.storage.gear.length} armaments stored`, go('Open', 'gear-vault')),
      ]) + subpanel('Flasks', list([
        row('Red Lantern Flask', 'Restores 47% Health in battle', value('×' + v.heal)),
        row('Blue Lantern Flask', 'Restores 60% Focus in battle', value('×' + v.blue)),
      ]));
      break;
    case 'backpack': {
      const pack = backpacks[s.storage.tier];
      const next = backpacks[s.storage.tier + 1];
      body = packNavigation(id) + subpanel(pack.name, list([
        row('Carry capacity', `${packCount(s)} of ${pack.capacity} units used. Excess rewards go to Courier Mail.`,
          go('Mail', 'mail')),
        ...(next ? [row(next.name, `${next.capacity} units · ${amountText(next.ash)} Ash`,
          button('Upgrade', 'pack-upgrade', 'pack-upgrade', unavailable || s.ash < next.ash, 'primary'))] : []),
      ])) + panel(...[['all', 'All'], ['Consumable', 'Supplies'], ['Material', 'Materials'], ['Key item', 'Key Items']].map(([key, label]) =>
        button(label, 'pack-filter:' + key, 'pack-filter-' + label.toLowerCase().replace(' ', '-'), false, key === ui.packFilter ? 'primary' : '')));
      const carried = Object.entries(items).filter(([key, info]) => game.amount(key) && (ui.packFilter === 'all' || info.type === ui.packFilter));
      body += carried.length ? list(carried.map(([key, item]) => row(item.name, `×${amountText(game.amount(key))} · ${item.description}`,
        item.type === 'Consumable' ? button('Use', 'use:' + key, 'use-' + key, unavailable) : ''))) : note('No items in this category.');
      break;
    }
    case 'field-bag':
      body = packNavigation(id) + note('Prepare two quick slots at a safe site. Using a supply in battle spends your turn and takes one from the backpack.')
        + s.storage.field.map((id, index) => subpanel('Quick Slot ' + (index + 1),
          list([row(id ? items[id].name : 'Empty', id ? `×${game.amount(id)} in the backpack` : 'Choose a supply below.')])
          + panel(...Object.keys(fieldSupplies).map((key) => button(items[key].name, `ready-supply:${index}@${key}`,
            `ready-${index}-${key}`, unavailable || id === key)), button('Clear', `ready-supply:${index}@empty`, `clear-slot-${index}`, unavailable || !id)))).join('');
      break;
    case 'item-vault':
    case 'gear-vault': {
      const { vault, gear: stored } = s.storage;
      const direction = ui.vaultDirection;
      const deposit = direction === 'deposit';
      body = panel(go('Ash Vault', 'vault'), go(id === 'item-vault' ? 'Equipment Vault' : 'Item Vault', id === 'item-vault' ? 'gear-vault' : 'item-vault'),
        go('Backpack', 'backpack'))
        + panel(...[['deposit', 'Deposit'], ['withdraw', 'Withdraw']].map(([key, label]) =>
          button(label, 'vault-direction:' + key, 'vault-mode-' + key, false, key === direction ? 'primary' : '')));
      if (id === 'gear-vault') {
        const eligible = deposit ? s.owned.filter((key) => !stored.includes(key) && !Object.values(s.equipment).includes(key)) : stored;
        body += note('Unequipped gear can be stored here. Reinforcements stay with the item.')
          + (eligible.length ? list(eligible.map((key) => row(gear[key].name, kitDescription(gear[key], s.upgrades[key] ?? 0),
            button(deposit ? 'Store' : 'Withdraw', `vault-gear:${direction}@${key}`, 'vault-gear-' + key, unavailable)))) :
            note(deposit ? 'No unequipped gear to deposit.' : 'No gear stored.'));
        break;
      }
      const quantity = ui.vaultQuantity;
      const available = Object.entries(items).filter(([key, item]) => item.type !== 'Key item' && (deposit ? game.amount(key) : vault[key]));
      body += subpanel('Transfer supplies', panel(...[1, 5, 'all'].map((amount) => button(
        amount === 'all' ? 'As many as fit' : '×' + amount, 'vault-quantity:' + amount, 'vault-quantity-' + amount,
        false, quantity === amount ? 'primary' : '')))
        + note(`Backpack ${packCount(s)} / ${backpacks[s.storage.tier].capacity} · Each vault item can stack to 9,999.`)
        + (available.length ? list(available.map(([key, item]) => row(item.name, `${game.amount(key)} carried · ${vault[key] ?? 0} stored`,
          button(deposit ? 'Store' : 'Withdraw', `vault-item:${direction}@${key}@${quantity}`, 'vault-item-' + key,
            unavailable || !transferCount(s, direction, key, quantity))))) : note(deposit ? 'No supplies to deposit.' : 'No supplies stored.')));
      break;
    }
    case 'materials':
      body = list(Object.entries(items).filter(([, item]) => item.type === 'Material').map(([key, item]) =>
        row(item.name, item.description, value('×' + game.amount(key))))) + go('Backpack', 'backpack');
      break;
    case 'effects':
      body = note(s.battle?.blight ? `Blight buildup ${s.battle.blight}%. At 100% it bursts for 16% of maximum Health.` : 'No active status buildup.')
        + list([row('Bleed', `Bleed weapons build Hemorrhage against an enemy. Current enemy buildup ${s.battle?.bleed ?? 0}%.`),
          row('Poise', 'Armor poise reduces Stamina lost to heavy blows. Breaking enemy poise costs it a turn.'), row('Equip load', b.weight + ' load affects dodge cost and stamina recovery.')])
        + subpanel('Buffs & Debuffs', list(Object.entries(effects).map(([key, effect]) =>
          row(effect.name, `${effect.type} · ${effect.subtype} · ${effect.detail}`,
            s.battle?.effects[key] ? value(s.battle.effects[key] + ' turns') : ''))));
      break;
    case 'travel':
      body = note('The Tide Bell and Cinder Bell can be recovered in either order.') + list(Object.entries(zones).map(([key, info]) => {
        const unlocked = game.unlocked(key);
        const description = unlocked ? info.biome + ' · ' + info.site :
          'Requires ' + info.prerequisites.map((foe) => foes[foe].name).join(' and ');
        return row(info.name, description, button(s.region === key ? 'Current' : unlocked ? 'Travel' : 'Locked',
          'travel:' + key, 'travel-' + key, unavailable || !unlocked || s.region === key));
      })) + panel(go('Current Region', 'journey'), go('Open World', 'world'));
      break;
    case 'world': {
      const environment = environmentFor(s, s.region);
      body = regionHeader(zone)
        + panel(go('World Atlas', 'atlas'), go('Gathering', 'gathering'), go('Creature Hunts', 'hunts'), go('PvE', 'pve'), go('PvP Practice', 'arena'), go('World Tiers', 'tiers'))
        + subpanel('Environment', list([row(environment.terrain, environment.climate, value(environment.period)),
          row(localRealms[s.world.realm].name, atlas[s.region].country)]))
        + subpanel('Explore Nearby', list(environment.paths.map((path, index) => {
          const explored = s.world.visited.includes(s.region + '-' + index);
          return row(path, explored ? 'Supplies recovered' : 'Unexplored route',
            button(explored ? 'Explored' : 'Scout', 'scout:' + index, 'scout-' + index, unavailable || explored));
        })));
      break;
    }
    case 'tiers': {
      const tier = s.tiers.selected;
      const level = capstoneLevel(tier);
      body = note('World Tiers scale campaign foes, hunts, dungeons, raids, trials, and towers. Higher tiers raise loot rarity and Ash rewards.')
        + panel(...rarities.map((rarity, index) => button('Tier ' + (index + 1), 'tier:' + (index + 1), 'world-tier-' + (index + 1),
          unavailable || index + 1 > s.tiers.unlocked, index + 1 === tier ? 'primary' : '')))
        + subpanel('World Tier ' + tier, list([row('Enemy strength and Ash', `${Math.round(tierScale(tier) * 100)}% of Tier 1`),
          row('Loot rarity', rarities[tier - 1])]))
        + (tier === s.tiers.unlocked && tier < MAX_WORLD_TIER ? subpanel('Capstone Encounter', list([
          row('Lantern Ascendant', `Reach Level ${level} to challenge the capstone and unlock Tier ${tier + 1}.`,
            button('Challenge', 'capstone', 'begin-capstone', unavailable || s.level < level, 'primary')),
        ])) : '');
      break;
    }
    case 'atlas': {
      const key = ui.atlasRegion || s.region;
      const entry = atlas[key];
      const open = game.unlocked(key);
      body = `<div class="world-atlas" aria-label="World map">${Object.entries(zones).map(([id, info]) =>
        button(info.name, 'atlas-region:' + id, 'atlas-' + id, false, key === id ? 'primary' : '')).join('')}</div>`
        + subpanel(zones[key].name, list([row('Continent', entry.continent), row('Country', entry.country),
          ...['city', 'town', 'village', 'valley', 'underground'].map((place) => row(titleCase(place),
            place === 'underground' ? expeditions[entry.underground].name : entry[place],
            button('View', 'atlas-place:' + place, 'atlas-place-' + place)))]))
        + panel(button(!open ? 'Locked' : key === s.region ? 'Current Region' : 'Travel', 'travel:' + key, 'atlas-travel', unavailable || !open || key === s.region),
          go('Dungeon Finder', 'finder'));
      break;
    }
    case 'atlas-place': {
      const key = ui.atlasRegion || s.region;
      const entry = atlas[key];
      const place = ui.place;
      const instance = expeditions[entry.underground];
      const detail = {
        city: { name: entry.city, controls: [['Lantern Market', 'merchant'], ['Guild Hall', 'guild'], ['Item Vault', 'item-vault']] },
        town: { name: entry.town, controls: [['Blacksmith', 'forge'], ['Professions', 'professions']] },
        village: { name: entry.village, controls: [['Rest at Shrine', 'shrine'], ['Courier Mail', 'mail']] },
        valley: { name: entry.valley, controls: [['Creature Hunts', 'hunts'], ['Gathering', 'gathering']] },
        underground: { name: instance.name, controls: [['Dungeon Finder', 'finder']] },
      }[place];
      body = regionHeader(zones[key]) + subpanel(detail.name, note(entry.continent + ' · ' + entry.country)
        + (key === s.region ? panel(...detail.controls.map(([label, viewId]) => go(label, viewId)),
          place === 'underground' ? button('Enter', 'instance:' + instance.id, 'atlas-enter-instance', unavailable || !game.expeditionOpen(instance.id), 'primary') : '') :
          button('Travel', 'travel:' + key, 'atlas-travel', unavailable || !game.unlocked(key), 'primary')));
      break;
    }
    case 'hunts': {
      const zoneId = ui.huntZone || s.region;
      const query = ui.huntQuery.trim().toLowerCase();
      const results = Object.values(hunts).filter((foe) => foe.zone === zoneId && (!query || foe.name.toLowerCase().includes(query)));
      const pages = Math.max(1, Math.ceil(results.length / 5));
      const page = Math.min(ui.huntPage, pages - 1);
      body = note(`${Object.keys(hunts).length} creatures across four regions. Pick a local creature to track or inspect a distant one.`)
        + panel(...Object.entries(zones).map(([key, region]) => button(region.name, 'hunt-zone:' + key, 'hunt-zone-' + key, false, zoneId === key ? 'primary' : '')))
        + `<label class="character-name">Search creatures<input id="hunt-search" type="search" value="${text(ui.huntQuery)}" autocomplete="off"></label>`
        + panel(button('Previous', 'hunt-page:prev', 'hunt-prev', page === 0), value(`${page + 1}/${pages} · ${results.length} creatures`),
          button('Next', 'hunt-page:next', 'hunt-next', page + 1 >= pages))
        + `<ul class="bestiary">${results.slice(page * 5, page * 5 + 5).map((foe) => `<li>${huntTile(foe)}<span><strong>${text(foe.name)}</strong>
          <small>${foe.boss ? 'Elite · ' : ''}${s.world.hunts[foe.id] ?? 0} victories</small></span>
          ${button('View', 'loot-table:' + foe.id, 'loot-' + foe.id)}</li>`).join('')}</ul>`;
      break;
    }
    case 'pve':
      body = regionHeader(zone) + list([
        row('Regional encounters', 'Repeatable patrols and campaign arc bosses.', go('Venture Forth', 'journey')),
        row('Dungeons, raids, and tower', 'Group-style encounters with local companions.', go('Dungeon Finder', 'finder')),
        row('Creature dossiers', 'Enemy affinities and drop tables.', go('Bestiary', 'bestiary')),
      ]) + panel(go('Creature Hunts', 'hunts'), go('Open World', 'world'));
      break;
    case 'arena':
      body = note('Fight local AI challengers with your equipped weapons and skills. The arena has its own rating and restores your adventuring supplies and vitals afterward.')
        + subpanel('Arena Standing', list([row(arenaRank(s.arena.rating), `${s.arena.wins} wins · ${s.arena.losses} losses`, value(`${s.arena.rating} rating`))]))
        + (game.inArena() ? go('Resume Duel', 'battle', 'primary') : subpanel('Challengers', list(Object.entries(rivals).map(([key, rival]) =>
          row(rival.name, `+${rival.points} rating on victory · Weak to ${rival.weakness}`, button('Duel', 'duel:' + key, 'duel-' + key, unavailable))))))
        + go('Open World', 'world');
      break;
    case 'shrine':
      body = regionHeader(zone) + note(zone.site + ' restores Health, Focus, Stamina and both flasks. Cleared bosses stay defeated.')
        + (s.cache ? note(`${amountText(s.cache.ash)} Ash awaits recovery in ${zones[s.cache.zone].name}.`) : '')
        + panel(button('Rest', 'rest', 'shrine-rest', inFight || Boolean(s.activity), 'primary'), go('Level Up', 'progression'))
        + button(`Short Rest · ${s.rules.hitDice}/${maxHitDice(s.level)} dice`, 'short-rest', 'shrine-short-rest',
          inFight || !s.rules.hitDice || v.health >= b.health && v.stamina >= b.stamina)
        + subpanel('Storage', panel(go('Ash Vault', 'vault'), go('Item Vault', 'item-vault'), go('Courier Mail', 'mail')));
      break;
    case 'journal':
      body = list([
        row('Bells of the Nameless', s.ending ? endings[s.ending].name : s.cleared.includes('king') ? 'The crown is silent. Choose what comes next.' : zone.hook, value(`${s.questClaims.filter((id) => id.startsWith('act-')).length}/12 acts`)),
        row('A Stone for Rook', s.rookQuest ? 'You returned warmth to the First Lantern.' : 'Craft a Hearthstone and deliver it to Rook in Ashroot Reach.',
          button(s.rookQuest ? 'Complete' : 'Deliver', 'rook', 'deliver-stone', unavailable || s.rookQuest || s.region !== 'ashroot' || !game.amount('stone'))),
      ]) + panel(go('Story Acts', 'acts', 'primary'), go('Side Quests', 'side-quests'))
        + panel(go('World Lore', 'lore'), go('Guild Contracts', 'contracts'), go('Bestiary', 'bestiary'));
      if (s.cleared.includes('king')) body += go(s.ending ? 'Read Ending' : 'Choose Ending', 'ending', 'primary');
      break;
    case 'acts':
    case 'side-quests': {
      const pool = id === 'acts' ? acts : sideQuests;
      const page = ui.questPage;
      const done = pool.filter((quest) => game.questStatus(quest.id) === 'Claimed').length;
      const pages = Math.ceil(pool.length / 4);
      body = note(id === 'acts' ? `${done}/${pool.length} acts complete · 24 chapters. After the First Bell, the Archive and Ember Court can be explored in either order.` :
        `${done}/${pool.length} side quests complete. Travel, craft, and earn renown alongside the campaign.`)
        + panel(button('Previous', 'quest-page:prev', 'quest-prev', page === 0), value(`${page + 1}/${pages}`), button('Next', 'quest-page:next', 'quest-next', page >= pages - 1))
        + list(pool.slice(page * 4, page * 4 + 4).map((quest) => {
          const state = game.questStatus(quest.id);
          return row((quest.number ? `Act ${quest.number} · ` : '') + quest.title, `${zones[quest.zone].name} · ${s.trackedQuest === quest.id ? 'Tracked' : state}`,
            button('Read', 'read-quest:' + quest.id, 'read-' + quest.id));
        })) + go('Quest Journal', 'journal');
      break;
    }
    case 'chapter': {
      const quest = quests[ui.chapter];
      const state = game.questStatus(quest.id);
      const isTracked = s.trackedQuest === quest.id;
      body = `<div class="sheet-line"><strong>${text(quest.title)}</strong>${value(state)}</div>`
        + note(zones[quest.zone].name + ' · ' + quest.objective)
        + panel(button(isTracked ? 'Untrack' : 'Track Quest', 'track-quest:' + quest.id, 'track-quest', state !== 'Open' && !isTracked),
          button('Claim ' + quest.reward + ' Ash', 'claim-quest:' + quest.id, 'claim-quest', state !== 'Ready' || unavailable, 'primary'))
        + (quest.chapters ? quest.chapters.map((chapter, index) => subpanel(`Chapter ${index + 1} · ${chapter.title}`,
          state === 'Locked' && index > 0 ? note('Opens with the act.') : storyMessage(chapter.text) + listen('chapter-' + index))).join('') :
          storyMessage(quest.text) + listen('quest'))
        + stopVoice() + go(quest.number ? 'Story Acts' : 'Side Quests', quest.number ? 'acts' : 'side-quests');
      break;
    }
    case 'field-log':
      body = (s.journal.length ? list([...s.journal].reverse().map((line) => row(line, ''))) :
        note('Your patrol victories, travel, shrine rests, and finished quests will appear here.'))
        + panel(go('Current Region', 'journey'), go('Quest Journal', 'journal'));
      break;
    case 'story':
    case 'lore':
      body = note('The royal house bound its subjects by taking their names. When Yggdrasil split, the stolen names rang out as bells. You wake nameless, outside the crown’s reach.')
        + list(Object.entries(zones).filter(([key]) => game.unlocked(key)).map(([, info]) =>
          row(info.name, id === 'lore' ? info.detail + ' ' + info.lore : info.hook,
            id === 'story' ? value(s.cleared.includes(info.boss) ? 'Cleared' : 'Open') : '')))
        + panel(id === 'story' ? go('World Lore', 'lore') : go('The Chronicle', 'story'), go('Quest Journal', 'journal'));
      break;
    case 'ending':
      body = s.ending ? storyMessage(endings[s.ending].text) + panel(listen('ending'), go('Crown of Roots', 'journey', 'primary')) + stopVoice() :
        s.cleared.includes('king') ? note('The bells remember those the crown erased. The choice is yours, and it opens the Crown Trials.')
          + panel(...Object.entries(endings).map(([key, ending]) => button(ending.name, 'ending:' + key, 'ending-' + key, false, 'primary'))) :
          note('The last bell is still held by the Unwritten King.');
      break;
    case 'party':
      body = systemBanner(4) + note('Recruit one local companion for your encounters.') + list(Object.entries(companions).map(([key, ally]) =>
        row(ally.name, ally.detail + (game.unlocked(ally.zone) ? '' : ' Find them in ' + zones[ally.zone].name + '.'),
          button(s.companion === key ? 'Dismiss' : 'Recruit', 'party:' + key, 'party-' + key, unavailable || !game.unlocked(ally.zone)))))
        + panel(go('Guild Hall', 'guild'), go('Guild Contracts', 'contracts')) + go('Dungeon Finder', 'finder');
      break;
    case 'guild': {
      const member = s.economy.guild;
      const active = member.active;
      const position = member.standing[active];
      const rank = guildRank(s.economy);
      const next = guildRanks[rank + 1];
      body = tradeNavigation('guild')
        + (active ? list([row(guildName(s.economy, active), `${guildRanks[rank].name} · ${position.points} standing${next ? ' / ' + next.at + ' to ' + next.name : ''}`, value('Member'))])
          + panel(button('Donate 3 Leaves', 'guild-donate', 'guild-donate', unavailable || game.amount('leaf') < 3),
            button('Claim Rank Reward', 'guild-rank', 'guild-rank', unavailable || position.claimed >= rank))
          : note('Join a local guild to earn standing, supply rewards, and merchant discounts.'))
        + list(Object.entries(guilds).filter(([key]) => key !== 'charter' || member.charter).map(([key, guild]) => row(
          guildName(s.economy, key), `${guild.focus} · ${guild.bonus}`,
          button(active === key ? 'Leave' : 'Join', 'guild:' + (active === key ? 'leave' : key), 'guild-' + key, unavailable))))
        + panel(member.charter ? '' : go('Found a Guild', 'charter'), go('Guild Contracts', 'contracts'));
      break;
    }
    case 'charter':
      body = note('Found an independent guild for 120 Ash. Its name and standing belong to this character.')
        + `<label class="character-name">Guild name <input id="guild-name" maxlength="24" autocomplete="off" value="${text(ui.guildDraft)}"></label>`
        + panel(go('Guild Hall', 'guild'), button('Found for 120 Ash', 'guild-found', 'guild-found', unavailable || s.ash < 120 || Boolean(s.economy.guild.charter), 'primary'));
      break;
    case 'finder': {
      const kind = ui.finderType;
      const matches = Object.values(expeditions).filter((entry) => entry.kind === kind && (!ui.localInstances || entry.zone === s.region || kind === 'tower'));
      const pages = Math.max(1, Math.ceil(matches.length / 5));
      const page = Math.min(ui.finderPage, pages - 1);
      const dungeonTotal = Object.values(expeditions).filter((entry) => entry.kind === 'dungeon').length;
      body = systemBanner(['dungeon', 'raid', 'tower'].indexOf(kind)) + panel(...[['dungeon', `Dungeons (${dungeonTotal})`], ['raid', 'Raids'], ['tower', 'Tower']].map(([key, label]) =>
        button(label, 'finder-type:' + key, 'finder-' + key, false, kind === key ? 'primary' : '')))
        + (s.activity ? go('Resume ' + expeditions[s.activity.id].name, 'battle', 'primary') : '')
        + (kind === 'tower' ? note(`Highest floor cleared: ${s.towerBest}/40. Return after each floor or climb on. New runs resume at your highest checkpoint.`) :
          panel(button(ui.localInstances ? 'This Region' : 'All Regions', 'finder-region', 'finder-region'), value(`${page + 1} / ${pages}`),
            button('‹', 'finder-page:prev', 'finder-prev', page === 0), button('›', 'finder-page:next', 'finder-next', page >= pages - 1)))
        + list(matches.slice(page * 5, page * 5 + 5).map((entry) => {
          const open = game.expeditionOpen(entry.id);
          const requirement = entry.prerequisite ? foes[entry.prerequisite].name : zones[entry.zone].prerequisites.map((key) => foes[key].name).join(' and ');
          const desc = open ? `${zones[entry.zone].name} · ${entry.floors} stages · suggested Lv ${entry.recommended}${s.completed.includes(entry.id) ? ' · Cleared' : ''}` : 'Locked · Defeat ' + requirement;
          return row(entry.name, desc, `<div class="paired-actions">${button('Loot', 'loot-table:' + entry.id, 'loot-' + entry.id, !open)}
            ${button(open ? 'Enter' : 'Locked', 'instance:' + entry.id, 'instance-' + entry.id, unavailable || !open)}</div>`);
        }));
      break;
    }
    case 'honor': {
      const earned = earnedHonors(s);
      const requirements = { initiate: 'Begin a journey', bell: 'Defeat the Hollow Bellkeeper', delver: 'Complete a dungeon', raid: 'Complete a raid',
        tower: 'Clear all 40 Rootspire floors', crown: 'Choose a campaign ending', apex: 'Reach level 720' };
      body = list(Object.entries(honors).map(([id, name]) => row(name, requirements[id],
        button(s.title === id ? 'Active' : earned.includes(id) ? 'Equip' : 'Locked', 'honor:' + id, 'honor-' + id, s.title === id || !earned.includes(id)))));
      break;
    }
    case 'bestiary': {
      const seen = Object.keys(s.bestiary).length;
      body = panel(...[['all', 'All'], ['patrol', 'Monsters'], ['boss', 'Arc Bosses']].map(([key, label]) =>
        button(label, 'bestiary-filter:' + key, 'bestiary-' + key, false, key === ui.bestiaryFilter ? 'primary' : '')))
        + note(`${seen}/${knownFoes.length} campaign foes discovered.`)
        + `<ul class="bestiary">${knownFoes.map(([key, foe], index) => {
          if (ui.bestiaryFilter === 'boss' && !foe.boss) return '';
          if (ui.bestiaryFilter === 'patrol' && foe.boss) return '';
          const entry = s.bestiary[key];
          const open = entry || (foe.zone === 'ashroot' && Object.hasOwn(modelPaths, key));
          return `<li>${open ? foeTile(index) : '<span class="foe-hidden" aria-hidden="true">?</span>'}<span><strong>${open ? text(foe.name) : 'Undiscovered'}</strong><small>${entry ?
            text(`${zones[foe.zone].name} · Weak to ${foe.weakness}${foe.resist ? ' · Resists ' + foe.resist : ''} · ${entry.won} victories`) :
            text(zones[foe.zone].name)}</small></span>${open ? button('View', 'loot-table:' + key, 'loot-' + key) : ''}</li>`;
        }).join('')}</ul>` + panel(go('Creature Hunts', 'hunts'), go('Dungeon Finder', 'finder'), go('Elden Ring Name Index', 'reference'));
      break;
    }
    case 'loot-table': {
      const key = ui.lootSource;
      const instance = Object.hasOwn(expeditions, key) ? expeditions[key] : null;
      const floor = ui.lootFloor === 'elite' ? (instance?.kind === 'tower' ? 5 : instance?.floors) : 1;
      const hunt = hunts[key];
      const foe = instance ? expeditionFoe(instance, floor, s.level) : foes[key] ?? hunt;
      if (!foe) { body = go('Bestiary', 'bestiary'); break; }
      const index = knownFoes.findIndex(([id]) => id === key);
      const portrait = hunt ? huntTile(hunt, 'dossier-portrait') : index >= 0 ? foeTile(index, 'dossier-portrait' + (key === 'king' ? ' king-portrait' : '')) : regionHeader(zones[foe.zone]);
      body = portrait + `<div class="sheet-line"><strong>${text(foe.name)}</strong>${value(foe.boss ? instance ? 'Guardian' : hunt ? 'Elite' : 'Arc Boss' : 'Monster')}</div>`
        + note(`Weak to ${foe.weakness}${foe.resist ? ' · Resists ' + foe.resist : ''}`)
        + (hunt ? button('Start Hunt', 'hunt:' + key, 'hunt-start', unavailable || foe.zone !== s.region, 'primary') : '')
        + (Object.hasOwn(modelPaths, key) ? go('Inspect 3D Model', 'model-view', 'primary') : '')
        + (instance ? panel(button('Opening Stage', 'loot-floor:patrol', 'loot-stage-patrol', ui.lootFloor === 'patrol'),
          button(instance.kind === 'tower' ? 'Floor 5 Warden' : 'Final Guardian', 'loot-floor:elite', 'loot-stage-elite', ui.lootFloor === 'elite')) : '');
      const unlocks = [...(foe.gear ?? []).map((id) => gear[id].name), ...(foe.spell ? [spells[foe.spell].name] : []),
        ...(bossRelics[key] ? [gear[bossRelics[key]].name] : [])];
      body += subpanel('Guaranteed on victory', list(Object.entries(foe.loot).map(([id, count]) =>
        row(items[id].name, '', value('×' + count)))))
        + (unlocks.length ? subpanel('First-time unlocks', list(unlocks.map((name) => row(name, '')))) : '')
        + subpanel('Bonus Drop Table', note(`Each entry rolls independently. Arcane adds ${discoveryBonus(s.ranks.arcane)} percentage points to each chance.`)
          + list(dropTable(foe, s.ranks.arcane).map(({ id, quantity, chance, rare }) =>
            row(items[id].name, `×${quantity} · ${rare ? 'Rare' : 'Common'}`, value(chance + '%')))));
      break;
    }
    case 'model-view': {
      const name = foes[ui.lootSource]?.name ?? 'Creature';
      body = foeTile(knownFoes.findIndex(([key]) => key === ui.lootSource), 'dossier-portrait model-portrait')
        + `<div class="creature-stage" id="creature-stage" aria-label="${text(name)} 3D preview" hidden></div>`
        + '<p id="model-status" role="status">Loading model…</p>'
        + panel(button('Turn Left', 'model-turn:left', 'model-left', true), button('Turn Right', 'model-turn:right', 'model-right', true));
      break;
    }
    case 'contracts': {
      const contract = s.contract;
      const location = zones[contract.zone].name;
      body = list([row('Guild Patrol', `Win three encounters in ${location} to earn Ash and Ashiron.`, value(`${contract.count}/3`))])
        + button('Claim Reward', 'contract', 'claim-contract', unavailable || contract.count < 3, 'primary')
        + note('A new regional contract is posted after each claim.');
      break;
    }
    case 'merchant': {
      const buying = ui.trade === 'buy';
      const quantity = ui.tradeQuantity;
      body = tradeNavigation('merchant') + `<div class="sheet-line"><strong>Merchant stock</strong>${value(amountText(s.ash) + ' Ash')}</div>`
        + panel(button('Buy', 'trade-mode:buy', 'mode-buy', false, ui.trade === 'buy' ? 'primary' : ''), button('Sell', 'trade-mode:sell', 'mode-sell', false, ui.trade === 'sell' ? 'primary' : ''))
        + panel(...[1, 5, 10].map((size) => button('×' + size, 'trade-quantity:' + size, 'trade-quantity-' + size, false, quantity === size ? 'primary' : '')))
        + panel(...[['all', 'All'], ['Material', 'Materials'], ['Consumable', 'Consumables']].map(([kind, label]) =>
          button(label, 'trade-filter:' + kind, 'trade-filter-' + kind, false, ui.tradeFilter === kind ? 'primary' : '')))
        + list(game.vendor().filter(([key]) => ui.tradeFilter === 'all' || items[key].type === ui.tradeFilter).map(([key, price, resale, stock]) => {
          const cost = (buying ? price : resale) * quantity;
          return row(items[key].name, `Owned ×${game.amount(key)}${buying ? ' · Stock ×' + stock : ''} · ${buying ? price : resale} Ash each`,
            button(cost + ' Ash', 'trade:' + key, 'trade-' + key, unavailable
              || (buying ? s.ash < cost || stock < quantity || itemRoom(s, key) < quantity : game.amount(key) < quantity || s.ash + cost > ASH_LIMIT)));
        }))
        + note('Stock refreshes 20 minutes after your first purchase in this region. Renown and guild rank can lower purchase prices.');
      break;
    }
    case 'auction': {
      const economy = s.economy;
      const now = Date.now();
      body = tradeNavigation('auction') + `<div class="sheet-line"><strong>Lantern Exchange</strong>${value(amountText(s.ash) + ' Ash')}</div>`
        + panel(...[['browse', 'Browse'], ['post', 'List Items'], ['mine', 'My Listings']].map(([key, label]) =>
          button(label, 'auction-tab:' + key, 'auction-' + key, false, ui.auctionTab === key ? 'primary' : '')));
      if (ui.auctionTab === 'post') {
        const goods = Object.keys(auctionItems).filter((item) => game.amount(item));
        const selected = goods.includes(ui.auctionDraft.item) ? ui.auctionDraft.item : goods[0];
        body += goods.length ? `<div class="exchange-form">
          <label class="character-name">Item<select id="auction-item">${goods.map((id) => `<option value="${id}"${id === selected ? ' selected' : ''}>${text(items[id].name)} · ×${game.amount(id)}</option>`).join('')}</select></label>
          <label class="character-name">Quantity<input id="auction-quantity" type="number" inputmode="numeric" min="1" max="10" value="${text(ui.auctionDraft.quantity)}"></label>
          <label class="character-name">Starting bid in Ash<input id="auction-price" type="number" inputmode="numeric" min="2" max="500000" value="${text(ui.auctionDraft.price)}"></label>
        </div>` + note('Listings run for 60 seconds. Buyout is 125% of the starting bid. An NPC sale pays through the courier after a 5% fee.')
          + button('Post Listing', 'auction-post', 'post-listing', unavailable || economy.lots.filter((lot) => lot.owner === 'player').length >= 3, 'primary')
          : note('Your inventory has no materials or consumables to list.');
      } else {
        const mine = ui.auctionTab === 'mine';
        const lots = economy.lots.filter((lot) => lot.owner === (mine ? 'player' : 'house'));
        body += lots.length ? `<ul class="detail-list exchange-lots">${lots.map((lot) => {
          const time = Math.max(0, Math.ceil((lot.closesAt - now) / 1000));
          const bid = nextBid(lot);
          const held = lot.bidder === 'you' ? lot.bid : 0;
          return `<li><span><strong>${text(items[lot.item].name)} ×${lot.quantity}</strong><small>${text(mine ? (lot.bidder ? 'NPC bid · ' + lot.bid + ' Ash' : 'Starting bid · ' + lot.opening + ' Ash') :
            lot.seller + (held ? ' · Your bid ' + held : ' · Next bid ' + bid))}</small><small data-auction-close="${lot.closesAt}">${time}s remaining</small></span>
          <div class="paired-actions">${mine ? button('Cancel', 'auction-cancel:' + lot.id, 'cancel-' + lot.id, unavailable || Boolean(lot.bidder)) :
            button('Bid ' + bid, 'auction-bid:' + lot.id, 'bid-' + lot.id, unavailable || Boolean(held) || bid >= lot.buyout || s.ash < bid)
            + button('Buy ' + lot.buyout, 'auction-buy:' + lot.id, 'buy-' + lot.id, unavailable || s.ash < lot.buyout - held)}</div></li>`;
        }).join('')}</ul>` : note(mine ? 'You have no open listings.' : 'The board is empty.');
        if (!mine && !lots.length) body += button('Refresh Board', 'auction-seed', 'auction-seed', unavailable, 'primary');
        body += note('NPC traders bid locally. A winning bid delivers items by mail. Outbid Ash also returns by mail.');
      }
      break;
    }
    case 'mail': {
      const inbox = s.economy.deliveries;
      body = tradeNavigation('mail') + (inbox.length ? list(inbox.map((mail) => {
        const contents = [mail.ash ? amountText(mail.ash) + ' Ash' : '', mail.quantity ? mail.quantity + ' × ' + items[mail.item].name : ''].filter(Boolean).join(' · ');
        const capacity = (mail.ash && s.ash < ASH_LIMIT) || (mail.quantity && itemRoom(s, mail.item));
        return row(deliveryTitle(mail), contents, button('Claim', 'mail:' + mail.id, 'claim-' + mail.id, unavailable || !capacity));
      })) : note('Your courier inbox is empty. Backpack overflow, guild rewards, and auction deliveries appear here.'))
        + panel(go('Backpack', 'backpack'), go('Item Vault', 'item-vault'));
      break;
    }
    case 'vault': {
      const vault = s.economy.vault;
      body = tradeNavigation('vault') + panel(go('Item Vault', 'item-vault'), go('Equipment Vault', 'gear-vault'))
        + list([row('Wallet', 'Available to spend', value(amountText(s.ash) + ' Ash')),
        row('Vault', 'Ash stored here stays safe when you fall.', value(amountText(vault) + ' Ash'))]);
      for (const [key, label, balance, room] of [['deposit', 'Deposit', s.ash, ASH_LIMIT - vault], ['withdraw', 'Withdraw', vault, ASH_LIMIT - s.ash]]) {
        body += panel(...[100, 500, 'all'].map((amount) => {
          const quantity = amount === 'all' ? balance : amount;
          return button(label + ' ' + amount, 'vault:' + key + '@' + amount, key + '-' + amount, unavailable || !quantity || balance < quantity || room < quantity);
        }));
      }
      break;
    }
    case 'recipes':
      body = systemBanner(3) + list(Object.entries(recipes).map(([key, recipe]) => {
        const item = items[recipe.makes] ?? gear[recipe.gear];
        const owned = recipe.gear && s.owned.includes(recipe.gear);
        return row(item.name, Object.entries(recipe.cost).map(([part, quantity]) => `${quantity} ${items[part].name}`).join(' · ') + (recipe.makes ? ' · Owned ×' + game.amount(recipe.makes) : ''),
          button(owned ? 'Made' : 'Craft', 'craft:' + key, 'craft-' + key, unavailable || !game.canPay(recipe.cost) || owned));
      })) + panel(go('Materials', 'materials'), go('Reinforce Weapon', 'forge'));
      break;
    case 'professions':
    case 'gathering': {
      const jobs = Object.entries(professions).filter(([key, job]) => id !== 'gathering' || job.harvest || key === 'skinning');
      body = note(id === 'gathering' ? `Gather in ${zone.name}. Each node replenishes after 30 seconds.` : 'Gather, craft, and improve equipment to gain profession XP. You can practice every trade.')
        + list(jobs.map(([key, job]) => row(job.name, `Rank ${jobRank(s, key)} · ${job.detail}`,
          button('Open', 'job-detail:' + key, 'job-' + key))));
      break;
    }
    case 'job': {
      const key = ui.job;
      const job = professions[key];
      if (!job) { body = go('Professions', 'professions'); break; }
      const ready = s.trades.ready[s.region + '-' + key] ?? 0;
      body = subpanel(job.name, list([row('Rank ' + jobRank(s, key), job.detail, value(s.trades.xp[key] + ' XP'))]));
      if (job.harvest || key === 'skinning') body += button(key === 'skinning' ? 'Skin Defeated Beast' : 'Gather',
        'gather:' + key, 'gather-' + key, unavailable || (key === 'skinning' ? !game.canSkin() : ready > Date.now()), 'primary');
      if (ready > Date.now()) body += `<p data-gather-ready="${ready}">Node replenishing. Reopens in ${Math.ceil((ready - Date.now()) / 1000)}s.</p>`;
      if (job.recipes) body += list(job.recipes.map((recipeId) => {
        const recipe = recipes[recipeId];
        const output = items[recipe.makes] ?? gear[recipe.gear];
        const owned = recipe.gear && s.owned.includes(recipe.gear);
        return row(output.name, Object.entries(recipe.cost).map(([material, quantity]) => `${quantity} ${items[material].name}`).join(' · '),
          button(owned ? 'Made' : 'Craft', 'craft:' + recipeId, 'job-craft-' + recipeId, unavailable || owned || !game.canPay(recipe.cost)));
      }));
      if (key === 'blacksmithing') body += panel(go('Blacksmith', 'forge'), go('Tempering', 'temper'), go('Masterworking', 'masterwork'));
      break;
    }
    case 'forge': {
      const cost = upgradeCost(s);
      const capped = cost.grade === MAX_UPGRADE;
      body = systemBanner(3) + list([row(b.weapon.name + ' +' + cost.grade, kitDescription(b.weapon, cost.grade)),
        row('Next reinforcement', capped ? 'Maximum reinforcement reached.' : `${cost.quantity} ${items[cost.material].name} · ${amountText(cost.ash)} Ash`,
          button(capped ? 'Max +25' : 'Reinforce', 'forge', 'forge-upgrade', unavailable || capped || game.amount(cost.material) < cost.quantity || s.ash < cost.ash, 'primary'))])
        + note('Each reinforcement adds 4 base weapon damage and 2 base spell damage. Higher grades require Veinheart Ore.')
        + panel(go('Tempering', 'temper'), go('Masterworking', 'masterwork'), go('Gems & Runes', 'sockets'), go('Professions', 'professions'));
      break;
    }
    case 'temper':
      body = subpanel(b.weapon.name, note('Temper grades 1–100 increase the selected effect. Replacing a temper starts its grade at 1.') + list(Object.entries(tempers).map(([key, entry]) => {
        const active = b.forge?.temper === key;
        const { grade, material, quantity, ash } = temperCost(b.forge, key);
        return row(entry.name, `${entry.detail}${active ? ' · Grade ' + grade : ''} · ${quantity} ${items[material].name} · ${ash} Ash`,
          button(grade >= MAX_QUALITY ? 'Max 100' : active ? 'Raise Grade' : 'Apply', 'temper:' + key, 'temper-' + key,
            unavailable || grade >= MAX_QUALITY || s.ash < ash || game.amount(material) < quantity));
      })));
      break;
    case 'masterwork': {
      const { stage, grade, cost, ash } = masterworkCost(s);
      const masterDamage = qualityBonuses({ master: stage }).damage;
      body = subpanel(b.weapon.name, list([row('Masterwork Grade', `+${masterDamage} base weapon damage`, value(stage + ' / ' + MAX_QUALITY)),
        ...(stage < MAX_QUALITY ? [row('Next Grade', `Requires +${grade} reinforcement · ${cost.iron} Ashiron · ${cost.core} Veinheart · ${ash} Ash`,
          button('Masterwork', 'masterwork', 'masterwork-apply', unavailable || b.upgrade < grade || s.ash < ash || !game.canPay(cost), 'primary'))] : []),
      ]));
      break;
    }
    case 'sockets':
      body = note(`${b.weapon.name} has one gem socket and one rune socket. Replacing a socket consumes the new item.`)
        + Object.entries(sockets).map(([type, options]) => {
          const rows = Object.entries(options).map(([key, perk]) => row(items[key].name, `${perk} · ${game.amount(key)} carried`,
            button(b.forge?.[type] === key ? 'Socketed' : 'Socket', `socket:${type}@${key}`, 'socket-' + key,
              unavailable || b.forge?.[type] === key || !game.amount(key))));
          return subpanel(titleCase(type), list(rows));
        }).join('')
        + go('Professions', 'professions');
      break;
    case 'combat-guide':
      body = list([
        row('Light / Heavy', 'Heavy attacks spend more Stamina and break poise faster.'), row('Guard / Dodge', 'Guard tracking thrusts. Dodge sweeps, heavy blows, and blight.'),
        row('Spell / Flasks', 'Spells consume Focus. Flasks are safest during enemy recovery.'),
        row('Weapon Art', 'Spend Focus on an attack determined by your equipped weapon. Read the weakness shown before acting.'),
        row('Recover', 'Wait for an opening to restore extra Stamina.'),
        row('Auto-Battle', 'Uses the visible intent, available resources, and current equipment. Stops after victory or defeat.'),
      ]) + panel(go('Venture Forth', 'journey', 'primary'), go('D20 Rules', 'rules'));
      break;
    case 'rules': {
      const origin = classes[s.identity.origin];
      body = panel(...Object.entries(ruleModes).map(([key, label]) => button(label, 'rules-mode:' + key, 'rules-' + key, false,
        settings.ruleMode === key ? 'primary' : '')))
        + note('D20 combat applies to new encounters. Attack rolls target Armor Class, natural 20s double damage dice, and Constitution saves reduce blight. Armor, Focus, and Stamina also affect the fight.')
        + (context.inGame ? panel(go('Field Skill Check', 'challenge')) : '')
        + list([row('Proficiency bonus', 'Add to attacks and trained skills. It increases at levels 5, 9, 13, and 17.', value(signed(proficiency(s)))),
          row('Armor Class', 'Dexterity, armor, and your shield determine your AC.', value(playerArmorClass(s, b)))])
        + `<dl class="creator-stats rules-abilities">${Object.entries(abilities).map(([key, ability]) => `<div><dt>${ability.name}</dt><dd>${abilityScore(s, key)} (${signed(modifier(s, key))})</dd></div>`).join('')}</dl>`
        + list(Object.entries(skills).map(([key, skill]) => row(skill.name,
          abilities[skill.ability].name + (trained(origin, key) ? ' · Trained' : ''), value(signed(skillBonus(s, origin, key))))));
      break;
    }
    case 'challenge': {
      const challenge = challenges[s.region];
      const skill = skills[challenge.skill];
      const bonus = skillBonus(s, classes[s.identity.origin], challenge.skill);
      const outcome = s.rules.checks[s.region];
      const mode = game.challengeMode(s.region);
      body = list([row(challenge.title, `${skill.name} ${signed(bonus)} vs DC ${challenge.dc} · ${titleCase(mode)}`, value(zone.name)),
        row('Success reward', `${challenge.count} × ${items[challenge.item].name}`, value(challenge.ash + ' Ash'))])
        + (outcome ? note(`${outcome.passed ? 'Succeeded' : 'Failed'} · ${naturalLabel(outcome)} vs DC ${challenge.dc}.`)
          : panel(button('Roll D20', 'skill-check:' + s.region, 'roll-challenge', unavailable, 'primary')))
        + note('A companion with local knowledge can grant advantage. Heavy equipment can give disadvantage on Stealth. Each region has one check.')
        + panel(go('D20 Rules', 'rules'), go('Patrol', 'journey'));
      break;
    }
    case 'difficulty':
      body = list(Object.keys(difficulties).map((name) => row(name, name === 'Story' ? 'Enemies deal less damage.' : name === 'Hard' ? 'Stronger enemies and more Ash.' : 'Standard balance.',
        button(settings.difficulty === name ? 'Selected' : 'Select', 'difficulty:' + name, 'difficulty-' + name.toLowerCase(), settings.difficulty === name))));
      break;
    case 'options':
      body = panel(go('Language', 'language'), go('Updates & Patch Notes', 'updates')) + list([
        row('Gameplay', 'Difficulty, auto-save, and default auto-battle', go('Open', 'gameplay')),
        row('Build & Version', `v${VERSION} · ${BUILD}`, go('Open', 'version')),
        row('Soundtrack', '30 original tracks, with music and volume controls', go('Open', 'soundtrack')),
        row('Sound Effects', 'Combat, storage, and loot cues', go('Open', 'sound-effects')),
        row('Narration', 'Voiced campaign dialogue and chapters', go('Open', 'narration')),
        row('Display', 'Text size and contrast', go('Open', 'display')),
        row('Controls', 'Touch actions and desktop shortcuts', go('Open', 'controls')),
        row('About', 'The game and its setting', go('Open', 'about')),
      ]) + go('Restore Defaults', 'reset-settings');
      break;
    case 'language':
      body = list(Object.entries(languages).map(([key, label]) => row(label, '',
        button(settings.language === key ? 'Selected' : 'Select', 'language:' + key, 'language-' + key, settings.language === key))))
        + note('Campaign prose and item descriptions use their original English text.');
      break;
    case 'gameplay':
      body = list([
        row('Difficulty', settings.difficulty, go('Change', 'difficulty')),
        row('Auto-Save', settings.autoSave ? 'On' : 'Off', button(settings.autoSave ? 'Turn off' : 'Turn on', 'auto-save', 'option-autosave')),
        row('Auto-Battle by default', 'Start new encounters with tactical auto-battle.',
          button(settings.defaultAuto ? 'On' : 'Off', 'option:defaultAuto', 'option-auto-battle')),
        row('Auto-Battle speed', 'Change the delay between automatic turns.', value(settings.autoSpeed + '×')),
        row('Combat rules', ruleModes[settings.ruleMode], go('Choose', 'rules')),
      ]) + go('Options', 'options');
      body = panel(...[0.75, 1, 1.5, 2].map((speed) => button(speed + '×', 'speed:' + speed, 'speed-' + String(speed).replace('.', '-'), false,
        settings.autoSpeed === speed ? 'primary' : ''))) + body;
      break;
    case 'display':
      body = list([
        row('Large text', 'Increase text size in detail panels.', button(settings.largeText ? 'On' : 'Off', 'option:largeText', 'option-large-text')),
        row('High contrast', 'Brighten labels and borders.', button(settings.highContrast ? 'On' : 'Off', 'option:highContrast', 'option-high-contrast')),
        row('Combat key hints', 'Show keyboard shortcuts on desktop combat controls.', button(settings.hotkeys ? 'On' : 'Off', 'option:hotkeys', 'option-hotkeys')),
      ]) + go('Options', 'options');
      break;
    case 'controls':
      body = note('Tap any action to spend a turn. On desktop, the number keys choose a combat action when the encounter is open.')
        + list(Object.values(combatActions).map(([label, code]) => row(label, '', value(code.slice(-1)))))
        + go('Combat Overview', 'combat-guide');
      break;
    case 'reset-settings':
      body = note('Restore default difficulty, audio, display, and auto-battle settings. Your character and progress will be kept.')
        + panel(button('Restore Settings', 'reset-prefs', 'reset-prefs', false, 'primary'), go('Cancel', 'options'));
      break;
    case 'version':
      body = list([
        row('Game version', VERSION + ' · ' + BUILD), row('Save format', 'Version ' + s.version + ' · earlier dashboard saves migrate on load'),
        row('Studio', 'ArkansasIo'), row('Game runtime', 'Rootlight Engine · browser RPG runtime'),
        row('Campaign', `${Object.keys(zones).length} regions · 12 acts · ${MAX_LEVEL} levels · ${Object.keys(races).length} races · ${Object.keys(classes).length} classes`),
        row('Expeditions', '40 dungeons · 4 raids · 40 tower floors'), row('Music', Object.keys(tracks).length + ' selectable tracks'),
      ]) + panel(go('About', 'about'), go('Engine Systems', 'engine'), go('Updates & Patch Notes', 'updates'), go('Options', 'options'));
      break;
    case 'engine':
      body = subpanel(engine.name + ' ' + engine.version, list([
        row('Runtime', 'Browser RPG with a game loop that pauses while the page is hidden.'),
        row('Rendering', 'Responsive 2D interface and WebGL creature previews.'),
        row('Save System', 'Character storage, saved preferences, and optional auto-save.', value(settings.autoSave ? 'On' : 'Off')),
        row('Audio', 'Music, combat effects, and optional device narration.', value(voice.supported ? 'Voice API available' : 'Text only')),
      ])) + panel(go('Sound Effects', 'sound-effects'), go('Options', 'options'));
      break;
    case 'about':
      body = note('Yggdrasil Chronicles is a single-player dark fantasy RPG. The Shattering broke the world tree, and four bells still hold the names the royal house stole.')
        + note('Explore through regional menus, fight turn-based encounters, and return to lantern shrines to prepare for the next expedition. Companions and the guild operate locally.')
        + panel(go('Build & Version', 'version'), go('Development Credits', 'credits')) + go('Elden Ring Name Index', 'reference');
      break;
    case 'reference': {
      const category = ui.referenceType;
      const query = ui.referenceQuery.trim().toLowerCase();
      const matches = reference[category].filter((name) => name.toLowerCase().includes(query));
      const pages = Math.max(1, Math.ceil(matches.length / 9));
      const page = Math.min(ui.referencePage, pages - 1);
      body = note('A partial name index from community references for the base game and expansion.')
        + `<div class="slot-grid">${Object.keys(reference).map((name) => button(titleCase(name),
          'reference-type:' + name, 'reference-' + name, false, category === name ? 'primary' : '')).join('')}</div>`
        + `<label class="character-name">Search ${text(category)} <input id="reference-search" type="search" value="${text(ui.referenceQuery)}" autocomplete="off"></label>`
        + panel(button('Previous', 'reference-page:prev', 'reference-prev', page === 0),
          value(`${page + 1}/${pages} · ${matches.length} names`), button('Next', 'reference-page:next', 'reference-next', page >= pages - 1))
        + (matches.length ? list(matches.slice(page * 9, page * 9 + 9).map((name) => row(name, ''))) : note('No matching names.'));
      break;
    }
    case 'save-settings':
      body = list([
        row('Save character', `Store progress in Slot ${settings.slot}.`, button('Save', 'save', 'save-from-settings')),
        row('Auto-Save', settings.autoSave ? 'On' : 'Off', button(settings.autoSave ? 'Turn off' : 'Turn on', 'auto-save', 'auto-from-settings')),
        row('Title screen', 'Return to New Game, Continue, Options and Credits.', button('Return', 'title', 'return-title')),
      ]) + go('Save Slots', 'save-slots');
      break;
    case 'save-slots':
      body = list(context.slots.map((save, index) => row(`Slot ${index + 1}`,
        `${save ? save.name + ' · Level ' + save.level : t('Empty')}${settings.slot === index + 1 ? ' · ' + t('Selected') : ''}`,
        button(save ? 'Load' : 'Create', 'select-save:' + (index + 1), 'select-slot-' + (index + 1), context.inGame))))
        + (context.inGame ? note('Return to the title screen to switch slots.') : go('Local Realms', 'realms'));
      break;
    case 'realms':
      body = note('Choose a realm for new characters. Your existing journeys keep the realm in their save slot.')
        + list(Object.entries(localRealms).map(([key, realm]) => row(realm.name, realm.detail,
          button(settings.realm === key ? 'Selected' : 'Select', 'realm-profile:' + key, 'realm-' + key, context.inGame || settings.realm === key))));
      break;
    case 'updates':
      body = list([row('Installed Version', VERSION, button(settings.seenRelease === VERSION ? 'Read' : 'Mark as Read',
        'mark-release', 'mark-release', settings.seenRelease === VERSION))])
        + releases.map((release) => subpanel(`v${release.version} · ${release.name}`,
          (release.date ? note(release.date) : '') + list(release.notes.map((line) => row(line, ''))))).join('');
      break;
    case 'soundtrack': {
      const catalogue = Object.values(tracks);
      const current = tracks[audio.selected];
      const pages = Math.ceil(catalogue.length / 5);
      body = `<div class="sheet-line"><strong>${text(current.name)}</strong>${value(catalogue.length + ' tracks')}</div>`
        + panel(button(settings.music ? 'Music On' : 'Music Off', 'music', 'music-toggle', false, settings.music ? 'primary' : ''),
          button(settings.effects ? 'Effects On' : 'Effects Off', 'effects', 'effects-toggle', false, settings.effects ? 'primary' : ''),
          button('Follow Game', 'score:auto', 'score-auto', !ui.manualScore))
        + `<label class="volume">Volume <input id="audio-volume" type="range" min="0" max="100" value="${settings.volume}"><span id="volume-value">${settings.volume}%</span></label>`
        + panel(button('Previous', 'score-page:prev', 'score-prev', ui.scorePage === 0), value(`${ui.scorePage + 1} / ${pages}`),
          button('Next', 'score-page:next', 'score-next', ui.scorePage >= pages - 1))
        + list(catalogue.slice(ui.scorePage * 5, ui.scorePage * 5 + 5).map((track) =>
          row(track.name, `${track.scene} · ${track.bpm} BPM`, button(
            current.id === track.id && settings.music ? 'Playing' : 'Play', 'track:' + track.id, 'track-' + track.id,
            current.id === track.id && settings.music && audio.unlocked))));
      break;
    }
    case 'sound-effects':
      body = panel(button(settings.effects ? 'Effects On' : 'Effects Off', 'effects', 'effects-toggle', false, settings.effects ? 'primary' : ''),
        go('Music & Volume', 'soundtrack'))
        + subpanel('Combat cues', list([['hit', 'Weapon hit'], ['guard', 'Shield block'], ['miss', 'Miss'], ['critical', 'Critical hit'],
          ['stagger', 'Poise break'], ['hurt', 'Damage taken']].map(([cue, label]) =>
          row(label, '', button('Preview', 'preview-sound:' + cue, 'preview-' + cue, !settings.effects)))))
        + subpanel('Inventory cues', list([['loot', 'Loot collected'], ['deposit', 'Deposit'], ['withdraw', 'Withdrawal'], ['pack', 'Backpack upgrade']].map(([cue, label]) =>
          row(label, '', button('Preview', 'preview-sound:' + cue, 'preview-' + cue, !settings.effects)))));
      break;
    case 'narration':
      body = list([row('Story voice', 'Reads the story text using an available device voice.',
        button(settings.narration ? 'On' : 'Off', 'option:narration', 'option-narration', false, settings.narration ? 'primary' : ''))])
        + subpanel('Reading speed', panel(...[0.8, 1, 1.2].map((rate) => button(rate + '×', 'voice-rate:' + rate,
          'voice-rate-' + String(rate).replace('.', '-'), false, settings.voiceRate === rate ? 'primary' : ''))))
        + panel(button('Preview Voice', 'narrate:sample', 'listen-sample', !settings.narration || !voice.supported))
        + stopVoice();
      break;
    case 'credits': {
      const developer = 'github.com/ArkansasIo';
      body = note('Yggdrasil Chronicles · The Shattered Realms')
        + '<h3 class="credits-heading">Creative & Game Development</h3>' + list([
          row('Project creator', `${developer} · Game concept, creative direction, title, and visual references.`),
          row('Development', `${developer} · Game design, programming, combat, progression, saves, and touch interface.`),
          row('Narrative & world design', `${developer} · The Bells of the Nameless, region lore, encounters, and endings.`),
        ])
        + '<h3 class="credits-heading">Art & Audio</h3>' + list([
          row('Visual development', `${developer} · Original title landscape, region and expedition scenes, character portraits, and equipment artwork.`),
          row('Score & sound design', `${developer} · The Lantern Vigil, The Unwritten King, 28 additional scores, and combat and shrine cues.`),
        ])
        + '<h3 class="credits-heading">Testing & References</h3>' + list([
          row('Playtesting', `${developer} · Phone and desktop interaction checks, progression and encounter tests.`),
          row('Design reference', 'Elden Ring by FromSoftware.'),
          row('Rules reference', 'Dungeons & Dragons fifth-edition free rules.'),
          row('Name index sources', 'Elden Ring Wiki and the public EldenRingTool item index.'),
        ]) + panel(go('Build & Version', 'version'), go('About', 'about'));
      break;
    }
    case 'new-game':
      body = note('You can create a character before replacing your current journey. The save changes when you begin the new journey.')
        + panel(button('Create Character', 'new-confirm', 'confirm-new-game', false, 'primary'), button('Cancel', 'close', 'cancel-new-game'));
      break;
    default:
      body = note('Open an entry from the dashboard.');
  }
  return [id === 'profile' ? s.identity.name : t(titles[id] ?? 'Yggdrasil Chronicles'), body + status(ui.message)];
}
