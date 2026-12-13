import { createInput } from 'aura-kit';
import { asset } from 'aura-kit/media.js';
import { classes, portraitClass, races } from './character.js';
import { localRealms } from './adventure.js';
import { acts, prologue, quests, sideQuests } from './chronicle.js';
import { makeCreator } from './creator.js';
import { expeditions } from './expeditions.js';
import { hunts } from './hunts.js';
import { languages, localizedPrologue, setLocale, translate as t } from './localization.js';
import { sections, icon, iconSlot } from './menu.js';
import { createNarration } from './narration.js';
import { endings, foes, items, zones } from './rpg-content.js';
import { RPG, bestAction, build, combatActions, difficulties } from './rpg.js';
import { amountText, modelPaths, renderView } from './rpg-views.js';
import { releases } from './releases.js';
import { ruleModes } from './rules.js';
import { startRuntime } from './runtime.js';
import { createSoundtrack, tracks } from './soundtrack.js';
import { bindVerticalScroll } from './vertical-scroll.js';

const $ = (selector) => document.querySelector(selector);
const bridge = window.AuraSlice;
const nav = $('#sections');
const dialog = $('#detail');
const content = $('#detail-content');
const closeDetail = $('#close-detail');
const backDetail = $('#back-detail');
const notice = $('#notice');
const characterKey = 'dashboard.character';
const settingsKey = 'dashboard.settings';
const defaultSettings = { difficulty: 'Normal', autoSave: true, music: true, effects: true, volume: 55, defaultAuto: false, autoSpeed: 1,
  hotkeys: true, largeText: false, highContrast: false, ruleMode: 'classic', narration: true, voiceRate: 1,
  slot: 1, seenRelease: '', language: 'en', realm: 'lantern' };
const saves = Array.from({ length: 5 }, (_, index) => ({ key: index ? `${characterKey}.${index + 1}` : characterKey, snapshot: null }));
const autoSpeeds = [0.75, 1, 1.5, 2];
const regionTracks = { ashroot: 'roots', archive: 'silt', ember: 'hearth', crown: 'lastroot' };
const encounterTracks = { bramble: 'bramble', bellkeeper: 'bellkeeper', silt: 'indexer', ferryman: 'ferryman', slag: 'artisan', regent: 'regent', crownshade: 'shade', king: 'king', trial: 'trial' };
const audio = createSoundtrack();
const voice = createNarration(drawVoiceStatus);
let game = new RPG();
let settings = { ...defaultSettings };
let expanded = '';
let activeDetail = '';
let ready = false;
let hasRun = false;
let inGame = false;
let creating = false;
let noticeTimer;
let saveQueue = Promise.resolve();
let fightInput;
let nextAuto = 0;
let nextExchangeTick = 0;
let creatureView;
let modelAngle = null;
let introTimer;
let introDeadline = 0;
let storageReady = true;
let prologuePage = 0;
let pendingCharacter = null;
const detailHistory = [];

const ui = { gearSlot: 'weapon', trade: 'buy', tradeQuantity: 1, tradeFilter: 'all', batch: 1, batchLabel: '1', scorePage: 0, finderType: 'dungeon', finderPage: 0, localInstances: false,
  referenceType: 'weapons', referencePage: 0, referenceQuery: '', chapter: 'act-1', questPage: 0, questKind: 'acts',
  guildDraft: '', auctionTab: 'browse', auctionDraft: { item: '', quantity: '1', price: '25' },
  packFilter: 'all', vaultDirection: 'deposit', vaultQuantity: 1, bestiaryFilter: 'all', lootSource: '', lootFloor: 'patrol',
  atlasRegion: '', place: 'city', huntZone: '', huntPage: 0, huntQuery: '',
  auto: false, keyboard: false, manualScore: '', message: '' };
const creator = makeCreator($('#character-creator'), returnTitle, openPrologue);

function updateLanguage() {
  setLocale(settings.language);
  const labels = { 'start-game': 'Start', 'new-game': 'New Game', 'continue-game': 'Continue', 'title-saves': 'Save Slots',
    'title-options': 'Options', 'title-credits': 'Credits', 'skip-intro': 'Skip Intro', 'prologue-listen': 'Listen',
    'prologue-stop': 'Stop', 'prologue-back': 'Previous', 'prologue-edit': 'Edit Character' };
  for (const [id, label] of Object.entries(labels)) document.getElementById(id).textContent = t(label);
  closeDetail.setAttribute('aria-label', t('Close'));
  backDetail.setAttribute('aria-label', t('Back'));
  for (const element of nav.querySelectorAll('[data-label]')) element.textContent = t(element.dataset.label);
}

function drawVoiceStatus() {
  const { state } = voice.info();
  const active = state === 'starting' || state === 'speaking';
  const messages = { starting: 'Starting narration…', speaking: 'Narrating', unavailable: 'A device voice is unavailable. The full dialogue is shown above.' };
  for (const status of document.querySelectorAll('.voice-status')) status.textContent = messages[state] ?? '';
  for (const button of document.querySelectorAll('#prologue-stop, #stop-narration')) button.disabled = !active;
}

function narrate(line, language) {
  if (settings.narration && line) voice.speak(line, settings.voiceRate, settings.volume / 100, language);
}

function renderPrologue() {
  voice.stop();
  const page = localizedPrologue(prologuePage, prologue[prologuePage]);
  $('#prologue-step').textContent = `${t('Prologue')} · ${prologuePage + 1} / ${prologue.length}`;
  $('#prologue-title').textContent = page.title;
  $('#prologue-speaker').textContent = page.speaker ?? t('Narrator');
  $('#prologue-text').textContent = page.text;
  $('#prologue-back').disabled = prologuePage === 0;
  $('#prologue-next').textContent = t(prologuePage + 1 === prologue.length ? 'Enter Ashroot Reach' : 'Continue');
  $('#prologue-listen').disabled = !settings.narration || !voice.info().supported;
  drawVoiceStatus();
  $('#prologue-title').focus({ preventScroll: true });
}

function openPrologue(identity) {
  pendingCharacter = identity;
  prologuePage = 0;
  creating = false;
  $('#character-creator').hidden = true;
  $('#prologue').hidden = false;
  renderPrologue();
}

function finishIntro() {
  if ($('#studio-intro').hidden) return;
  clearTimeout(introTimer);
  $('#studio-intro').hidden = true;
  $('#title-screen').hidden = false;
  $('#start-game').focus({ preventScroll: true, focusVisible: false });
}

function drawNavigation() {
  nav.innerHTML = sections.map(([id, label, glyph, links]) => `
    <section>
      <button type="button" id="section-${id}" class="section-toggle" data-section="${id}" aria-expanded="false" aria-controls="links-${id}">
        ${iconSlot(glyph)}<span data-label="${label.replaceAll('&', '&amp;')}">${t(label)}</span><span class="disclosure" data-icon="chevron">${icon('chevron')}</span>
      </button>
      <ul id="links-${id}" class="section-links" hidden>
        ${links.map(([key, title, symbol]) => `<li><button type="button" id="link-${id}-${key}" class="section-link" data-detail="${key}" aria-haspopup="dialog">${iconSlot(symbol)}<span data-label="${title.replaceAll('&', '&amp;')}">${t(title)}</span></button></li>`).join('')}
      </ul>
    </section>`).join('');
}

function toggleSection(id) {
  const previous = expanded;
  const button = $(`#section-${id}`);
  const offset = button.getBoundingClientRect().top - nav.getBoundingClientRect().top;
  expanded = previous === id ? '' : id;
  if (previous) {
    $(`#section-${previous}`).setAttribute('aria-expanded', 'false');
    $(`#links-${previous}`).hidden = true;
  }
  if (expanded) {
    button.setAttribute('aria-expanded', 'true');
    const links = $(`#links-${id}`);
    links.hidden = false;
    const newOffset = button.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    const firstRowBottom = links.firstElementChild.getBoundingClientRect().bottom - button.getBoundingClientRect().top;
    const maxOffset = Math.max(0, nav.clientHeight - firstRowBottom);
    nav.scrollTop += newOffset - Math.min(Math.max(0, offset), maxOffset);
  }
}

function updateDashboard() {
  const s = game.state;
  const b = build(s);
  const zone = zones[s.region];
  const race = races[s.identity.race];
  const origin = classes[s.identity.origin];
  $('#level').textContent = s.level;
  $('#profile-name').textContent = s.identity.name;
  $('#profile-origin').textContent = `${race.name} · ${origin.name}`;
  $('#profile').setAttribute('aria-label', `${s.identity.name}, level ${s.level}, ${race.name} ${origin.name}, ${zone.name}`);
  $('.portrait').className = 'portrait profile-ancestry ' + portraitClass(s.identity.race);
  $('#venture-label').textContent = t(s.battle ? 'Resume Encounter' : 'Venture Forth');
  $('#venture-region').textContent = s.trackedQuest ? quests[s.trackedQuest].objective : zone.name;
  $('#shrine-summary').textContent = `${zone.site} · ${amountText(s.ash)} Ash`;
  for (const key of ['health', 'focus', 'stamina']) {
    const meter = $(`[data-vital="${key}"] .track`);
    meter.setAttribute('aria-valuemax', b[key]);
    meter.setAttribute('aria-valuenow', s.vitals[key]);
    meter.style.setProperty('--fill', s.vitals[key] / b[key] * 100 + '%');
    meter.nextElementSibling.textContent = `${s.vitals[key]}/${b[key]}`;
  }
  $('#difficulty-value').textContent = settings.difficulty;
  $('#auto-save').setAttribute('aria-pressed', settings.autoSave);
  $('#auto-save-icon').innerHTML = icon(settings.autoSave ? 'checked' : 'unchecked');
  $('#continue-game').disabled = !hasRun;
  document.body.classList.toggle('display-large', settings.largeText);
  document.body.classList.toggle('display-contrast', settings.highContrast);
}

function view(id) {
  return renderView(id, { game, settings, ui, audio: audio.info(), voice: voice.info(), inGame,
    slots: saves.map(({ snapshot }) => snapshot ? { name: snapshot.identity?.name ?? 'Legacy Journey', level: snapshot.level ?? 1 } : null) });
}

async function showCreature() {
  const stage = $('#creature-stage');
  const path = modelPaths[ui.lootSource];
  const update = (state) => {
    if (!stage.isConnected) return;
    stage.hidden = state !== 'ready';
    stage.dataset.status = state;
    $('.model-portrait').hidden = state === 'ready';
    $('#model-status').textContent = state === 'ready' ? 'Drag the model to orbit, or use the turn buttons.' : '3D preview unavailable. The bestiary portrait is shown.';
    $('#model-left').disabled = $('#model-right').disabled = state !== 'ready';
  };
  try {
    const { mountCreature } = await import('./creature-model.js');
    if (stage.isConnected) creatureView = mountCreature(stage, path, update);
  } catch {
    update('unavailable');
  }
}

function showDetail(id, previous) {
  if (!dialog.open) detailHistory.length = 0;
  else if (activeDetail && activeDetail !== id && !previous) {
    detailHistory.push({ id: activeDetail, scroll: dialog.scrollTop, focus: document.activeElement.id, auto: ui.auto,
      lootSource: ui.lootSource, lootFloor: ui.lootFloor, chapter: ui.chapter });
    if (detailHistory.length > 20) detailHistory.shift();
  }
  creatureView?.dispose();
  voice.stop();
  creatureView = null;
  modelAngle = null;
  if (previous) {
    ui.lootSource = previous.lootSource;
    ui.lootFloor = previous.lootFloor;
    ui.chapter = previous.chapter;
  }
  if (inGame && id === 'auction') {
    syncExchange();
    if (ui.auctionTab === 'browse' && game.listExchange() && settings.autoSave) saveCharacter();
  }
  if (id === 'acts' || id === 'side-quests') {
    if (ui.questKind !== id) ui.questPage = 0;
    ui.questKind = id;
  }
  ui.auto = id === 'battle' && (previous?.auto ?? settings.defaultAuto) && game.fighting();
  if (ui.auto) nextAuto = performance.now() + 500 / settings.autoSpeed;
  activeDetail = id;
  ui.message = '';
  const [title, body] = view(id);
  $('#detail-title').textContent = title;
  content.innerHTML = body;
  if (content.querySelector('.voice-status')) drawVoiceStatus();
  if (!dialog.open) dialog.showModal();
  backDetail.hidden = !detailHistory.length;
  dialog.scrollTop = previous?.scroll ?? 0;
  const focus = previous?.focus && document.getElementById(previous.focus);
  (focus && !focus.disabled ? focus : closeDetail).focus({ preventScroll: true, focusVisible: false });
  if (id === 'model-view') showCreature();
  if (id === 'battle' && !fightInput) {
    const actions = Object.fromEntries(Object.entries(combatActions).map(([key, [, code]]) => [key, { keys: [code] }]));
    fightInput = createInput(actions, { touch: false, focusHint: false });
  }
  updateScore();
}

function refreshDetail() {
  if (!dialog.open || !activeDetail) return;
  if (activeDetail === 'model-view') return;
  const focusId = document.activeElement.id;
  const scrollTop = dialog.scrollTop;
  const [title, body] = view(activeDetail);
  $('#detail-title').textContent = title;
  content.innerHTML = body;
  if (content.querySelector('.voice-status')) drawVoiceStatus();
  const previous = document.getElementById(focusId);
  if (previous && !previous.disabled) previous.focus({ preventScroll: true });
  else if (focusId) closeDetail.focus({ preventScroll: true });
  dialog.scrollTop = scrollTop;
}

function syncExchange() {
  if (!game.settleExchange()) return;
  if (dialog.open && (activeDetail === 'mail' || activeDetail === 'auction' && ui.auctionTab !== 'post')) refreshDetail();
  if (settings.autoSave) saveCharacter();
}

function announce(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2400);
}

function store(key, state) {
  if (!storageReady) return Promise.reject(new Error('Save storage was unavailable at startup'));
  const snapshot = structuredClone(state);
  const write = saveQueue.then(() => bridge.state.set(key, snapshot));
  saveQueue = write.catch(() => {});
  return write;
}

async function saveCharacter(confirm = false) {
  const slot = saves[settings.slot - 1];
  const snapshot = structuredClone(game.state);
  slot.snapshot = snapshot;
  try {
    await store(slot.key, snapshot);
    if (confirm) announce('Journey saved');
  } catch {
    announce('Save unavailable');
  }
}

async function saveSettings() {
  try {
    await store(settingsKey, settings);
  } catch {
    announce('Settings could not be saved');
  }
}

function changedSettings() {
  updateDashboard();
  audio.configure(settings);
  saveSettings();
}

function toggleAutoSave() {
  settings.autoSave = !settings.autoSave;
  changedSettings();
  if (settings.autoSave && inGame) saveCharacter();
  ui.message = settings.autoSave ? 'Auto-Save on' : 'Auto-Save off';
  refreshDetail();
  if (!dialog.open) announce(ui.message);
}

function updateScore() {
  let track = ui.manualScore || 'lantern';
  const s = game.state;
  if (!ui.manualScore && inGame) {
    track = regionTracks[s.region];
    if (dialog.open) {
      if (activeDetail === 'battle' && s.battle) {
        const instance = s.activity && expeditions[s.activity.id];
        const combatTrack = instance ? (instance.kind === 'tower' ? 'trial' : instance.kind === 'raid' ? 'ferryman' : 'gate') : encounterTracks[s.battle.id];
        track = s.battle.outcome === 'defeat' ? 'fallen' : s.battle.outcome ? track : combatTrack;
      }
      if (['merchant', 'auction'].includes(activeDetail)) track = 'market';
      if (activeDetail === 'forge') track = 'forge';
      if (activeDetail === 'ending' && s.ending) track = s.ending;
    }
  }
  audio.select(track);
}

function change(result, message = '', effect = '', destination) {
  if (!result) {
    ui.message = 'That action is unavailable right now.';
    refreshDetail();
    return;
  }
  updateDashboard();
  if (destination) showDetail(destination);
  ui.message = message;
  if (message || !destination) refreshDetail();
  if (effect) audio.cue(effect);
  updateScore();
  if (settings.autoSave) saveCharacter();
}

function startGame(identity = null) {
  if (dialog.open) dialog.close();
  voice.stop();
  pendingCharacter = null;
  $('#prologue').hidden = true;
  if (identity) {
    game = new RPG(null, identity);
    game.state.world.realm = settings.realm;
    if (expanded) toggleSection(expanded);
    nav.scrollTop = 0;
    ui.gearSlot = 'weapon';
  }
  ui.auto = false;
  inGame = true;
  creating = false;
  hasRun = true;
  syncExchange();
  $('#title-screen').hidden = true;
  $('#character-creator').hidden = true;
  $('#dashboard').hidden = false;
  document.body.classList.remove('at-title');
  updateDashboard();
  updateScore();
  if (identity) saveCharacter();
  $('#venture').focus({ preventScroll: true, focusVisible: false });
}

function createCharacter() {
  if (dialog.open) dialog.close();
  inGame = false;
  creating = true;
  $('#dashboard').hidden = true;
  $('#title-screen').hidden = true;
  $('#character-creator').hidden = false;
  creator.reset();
}

function selectSave(slot) {
  if (inGame || !saves[slot - 1]) return;
  settings.slot = slot;
  const snapshot = saves[slot - 1].snapshot;
  hasRun = Boolean(snapshot);
  game = new RPG(snapshot);
  saveSettings();
  if (hasRun) startGame();
  else createCharacter();
}

function returnTitle() {
  if (dialog.open) dialog.close();
  voice.stop();
  pendingCharacter = null;
  $('#prologue').hidden = true;
  inGame = false;
  creating = false;
  ui.auto = false;
  $('#dashboard').hidden = true;
  $('#character-creator').hidden = true;
  $('#title-screen').hidden = false;
  document.body.classList.add('at-title');
  updateDashboard();
  updateScore();
  $('#start-game').focus({ preventScroll: true, focusVisible: false });
}

const commands = {
  view: (id) => showDetail(id),
  close: () => dialog.close(),
  'new-confirm': createCharacter,
  title: returnTitle,
  save: () => { dialog.close(); saveCharacter(true); },
  'select-save': (id) => selectSave(Number(id)),
  'mark-release': () => {
    settings.seenRelease = releases[0].version;
    saveSettings();
    refreshDetail();
  },
  language: (id) => {
    if (!Object.hasOwn(languages, id)) return;
    settings.language = id;
    updateLanguage();
    changedSettings();
    refreshDetail();
  },
  'auto-save': toggleAutoSave,
  rest: () => change(game.rest(), 'You rest. Your resources and flasks are restored.', 'rest'),
  'short-rest': () => change(game.shortRest(), 'You spend a hit die and recover Stamina.', 'rest'),
  'skill-check': (id) => change(game.attemptChallenge(id), '', 'click'),
  forage: () => change(game.forage(), 'Materials collected.', 'loot'),
  travel: (id) => change(game.travel(id), '', 'rest', 'journey'),
  begin: (id) => change(game.begin(id, settings.difficulty, settings.ruleMode), '', '', 'battle'),
  instance: (id) => change(game.startExpedition(id, settings.difficulty, settings.ruleMode), '', '', 'battle'),
  'next-stage': () => change(game.advanceExpedition(), '', '', 'battle'),
  'finder-type': (id) => {
    ui.finderType = id;
    ui.finderPage = 0;
    refreshDetail();
  },
  'finder-region': () => {
    ui.localInstances = !ui.localInstances;
    ui.finderPage = 0;
    refreshDetail();
  },
  'finder-page': (id) => {
    ui.finderPage = Math.max(0, ui.finderPage + (id === 'next' ? 1 : -1));
    refreshDetail();
  },
  'reference-type': (id) => {
    ui.referenceType = id;
    ui.referencePage = 0;
    ui.referenceQuery = '';
    refreshDetail();
  },
  'reference-page': (id) => {
    ui.referencePage = Math.max(0, ui.referencePage + (id === 'next' ? 1 : -1));
    refreshDetail();
  },
  'read-quest': (id) => {
    if (!Object.hasOwn(quests, id)) return;
    ui.chapter = id;
    showDetail('chapter');
  },
  'quest-page': (direction) => {
    const pages = Math.ceil((ui.questKind === 'acts' ? acts.length : sideQuests.length) / 4);
    ui.questPage = Math.max(0, Math.min(pages - 1, ui.questPage + (direction === 'next' ? 1 : -1)));
    refreshDetail();
  },
  'track-quest': (id) => change(game.trackQuest(id), ''),
  'claim-quest': (id) => change(game.claimQuest(id), 'Quest rewards collected.', 'loot'),
  honor: (id) => change(game.equipTitle(id), 'Title equipped.', 'click'),
  leave: () => {
    ui.auto = false;
    const destination = game.inArena() ? 'arena' : 'journey';
    change(game.leave(), '', '', destination);
  },
  rank: (id) => {
    const count = game.levelUp(id, ui.batch);
    change(count, count === 1 ? 'You gained one level.' : `You gained ${count} levels.`, 'level');
  },
  batch: (amount) => {
    ui.batch = Number(amount);
    ui.batchLabel = amount === '720' ? 'MAX' : amount;
    refreshDetail();
  },
  slot: (id) => { ui.gearSlot = id; refreshDetail(); },
  equip: (selection) => {
    const [id, slot] = selection.split('@');
    change(game.equip(id, slot), 'Equipment updated.', 'guard');
  },
  unequip: (id) => change(game.unequip(id), 'Equipment removed.', 'guard'),
  'preset-save': (id) => change(game.storePreset(Number(id)), 'Loadout saved.', 'click'),
  'preset-apply': (id) => change(game.applyPreset(Number(id)), 'Loadout equipped.', 'guard'),
  'pack-filter': (id) => { ui.packFilter = id; refreshDetail(); },
  'pack-upgrade': () => change(game.upgradePack(), 'Backpack capacity increased.', 'pack'),
  specialize: (id) => change(game.specialize(id), 'Weapon art specialization updated.', 'pack'),
  gather: (id) => change(game.gather(id), 'Gathered materials.', 'loot'),
  temper: (id) => change(game.temper(id), 'Weapon tempered.', 'forge'),
  masterwork: () => change(game.masterwork(), 'Masterwork complete.', 'forge'),
  socket: (selection) => {
    const [type, item] = selection.split('@');
    change(game.socket(type, item), 'Socket updated.', 'forge');
  },
  subclass: (id) => change(game.takeSubclass(Number(id)), 'Specialization selected.', 'level'),
  talent: (id) => {
    const [branch, tier] = id.split('-').map(Number);
    change(game.buyTalent(branch, tier), 'Talent learned.', 'level');
  },
  tier: (id) => change(game.chooseTier(Number(id)), 'World tier selected.', 'rest'),
  capstone: () => change(game.beginCapstone(settings.difficulty, settings.ruleMode), '', '', 'battle'),
  'job-detail': (id) => { ui.job = id; showDetail('job'); },
  scout: (id) => change(game.scoutPath(Number(id)), 'Route explored. Supplies recovered.', 'loot'),
  duel: (id) => change(game.startDuel(id, settings.difficulty, settings.ruleMode), '', '', 'battle'),
  'atlas-region': (id) => { ui.atlasRegion = id; refreshDetail(); },
  'atlas-place': (id) => { ui.place = id; showDetail('atlas-place'); },
  'realm-profile': (id) => {
    if (inGame || !Object.hasOwn(localRealms, id)) return;
    settings.realm = id;
    saveSettings();
    refreshDetail();
  },
  'hunt-zone': (id) => { ui.huntZone = id; ui.huntPage = 0; refreshDetail(); },
  'hunt-page': (delta) => { ui.huntPage = Math.max(0, ui.huntPage + (delta === 'next' ? 1 : -1)); refreshDetail(); },
  hunt: (id) => {
    if (Object.hasOwn(hunts, id)) change(game.beginHunt(id, settings.difficulty, settings.ruleMode), '', '', 'battle');
  },
  'ready-supply': (selection) => {
    const [slot, item] = selection.split('@');
    change(game.readySupply(Number(slot), item === 'empty' ? null : item), 'Field bag updated.', 'pack');
  },
  'vault-direction': (direction) => { ui.vaultDirection = direction; refreshDetail(); dialog.scrollTop = 0; },
  'vault-quantity': (amount) => { ui.vaultQuantity = amount === 'all' ? 'all' : Number(amount); refreshDetail(); },
  'vault-item': (selection) => {
    const [direction, id, amount] = selection.split('@');
    const count = game.transfer(direction, id, amount === 'all' ? amount : Number(amount));
    change(count, count ? `${direction === 'deposit' ? 'Stored' : 'Withdrew'} ${count} × ${items[id].name}.` : '', direction);
  },
  'vault-gear': (selection) => {
    const [direction, id] = selection.split('@');
    change(game.storeGear(direction, id), direction === 'deposit' ? 'Equipment stored.' : 'Equipment withdrawn.', direction);
  },
  'bestiary-filter': (id) => { ui.bestiaryFilter = id; refreshDetail(); },
  'loot-table': (id) => {
    if (!Object.hasOwn(foes, id) && !Object.hasOwn(expeditions, id) && !Object.hasOwn(hunts, id)) return;
    ui.lootSource = id;
    ui.lootFloor = 'patrol';
    showDetail('loot-table');
  },
  'loot-floor': (id) => { ui.lootFloor = id; refreshDetail(); },
  'model-turn': (direction) => { if (creatureView) modelAngle = creatureView.turn(direction === 'left' ? -1 : 1); },
  'preview-sound': (id) => audio.cue(id),
  narrate: (id) => {
    const quest = quests[ui.chapter];
    if (activeDetail === 'chapter' && quest) {
      if (id === 'quest') narrate(quest.text);
      else if (id === 'chapter-0' || (id === 'chapter-1' && game.questStatus(quest.id) !== 'Locked')) {
        narrate(quest.chapters?.[Number(id.slice(-1))]?.text);
      }
    } else if (activeDetail === 'ending' && id === 'ending') {
      narrate(endings[game.state.ending]?.text);
    } else if (activeDetail === 'narration' && id === 'sample') {
      narrate('Beneath Yggdrasil, even the roads have roots.');
    }
  },
  'stop-narration': () => voice.stop(),
  'voice-rate': (rate) => {
    settings.voiceRate = Number(rate);
    changedSettings();
    refreshDetail();
  },
  attune: (id) => change(game.attune(id), 'Spell attuned.', 'cast'),
  oath: (id) => change(game.takeOath(id), 'Oath sworn.', 'rest'),
  party: (id) => change(game.recruit(id), 'Party updated.', 'click'),
  craft: (id) => change(game.craft(id), 'Item crafted.', 'forge'),
  forge: () => change(game.reinforce(), 'Weapon reinforced.', 'forge'),
  use: (id) => change(game.use(id), 'Item used.', 'heal'),
  'trade-mode': (id) => { ui.trade = id; refreshDetail(); },
  'trade-quantity': (id) => { ui.tradeQuantity = Number(id); refreshDetail(); },
  'trade-filter': (id) => { ui.tradeFilter = id; refreshDetail(); },
  trade: (id) => change(game.trade(id, ui.trade === 'sell', ui.tradeQuantity), ui.trade === 'sell' ? 'Items sold.' : 'Items purchased.', 'click'),
  guild: (id) => change(game.joinGuild(id), id === 'leave' ? 'You left the guild.' : 'Guild joined.', 'click'),
  'guild-found': () => change(game.joinGuild('charter', ui.guildDraft), 'Your guild has been founded.', 'loot', 'guild'),
  'guild-donate': () => change(game.donateGuild(), 'Supplies donated. +5 standing.', 'click'),
  'guild-rank': () => change(game.claimGuildRank(), 'Rank rewards sent to Courier Mail.', 'loot'),
  'auction-tab': (id) => {
    syncExchange();
    ui.auctionTab = id;
    refreshDetail();
  },
  'auction-seed': () => change(game.listExchange(), 'New lots posted.', 'click'),
  'auction-bid': (id) => {
    syncExchange();
    change(game.tradeAuction(id, false), 'Bid placed. Ash is held until settlement.', 'click');
  },
  'auction-buy': (id) => {
    syncExchange();
    change(game.tradeAuction(id, true), 'Buyout complete. Check Courier Mail.', 'loot');
  },
  'auction-post': () => {
    const item = $('#auction-item').value;
    const quantity = Number($('#auction-quantity').value);
    const opening = Number($('#auction-price').value);
    syncExchange();
    const posted = game.postAuction(item, quantity, opening);
    if (posted) ui.auctionTab = 'mine';
    change(posted, 'Your items are listed for auction.', 'click');
  },
  'auction-cancel': (id) => {
    syncExchange();
    change(game.cancelAuction(id), 'Listing canceled. Items sent to Courier Mail.', 'click');
  },
  mail: (id) => change(game.claimMail(id), 'Delivery claimed.', 'loot'),
  vault: (selection) => {
    const [direction, amount] = selection.split('@');
    change(game.vault(direction, amount === 'all' ? amount : Number(amount)), direction === 'deposit' ? 'Ash deposited.' : 'Ash withdrawn.', direction);
  },
  contract: () => change(game.claimContract(), 'Contract reward claimed.', 'loot'),
  rook: () => change(game.giveStone(), 'Rook gives you a Waystone and 130 Ash.', 'loot'),
  ending: (id) => change(game.chooseEnding(id), 'The Crown Trials are open.', 'rest'),
  auto: () => {
    ui.auto = !ui.auto;
    nextAuto = performance.now() + 120;
    refreshDetail();
  },
  difficulty: (id) => {
    settings.difficulty = id;
    changedSettings();
    ui.message = 'Difficulty set to ' + id + '.';
    refreshDetail();
  },
  'rules-mode': (id) => {
    if (!Object.hasOwn(ruleModes, id)) return;
    settings.ruleMode = id;
    changedSettings();
    ui.message = ruleModes[id] + ' selected for new encounters.';
    refreshDetail();
  },
  music: () => { settings.music = !settings.music; changedSettings(); refreshDetail(); },
  effects: () => { settings.effects = !settings.effects; changedSettings(); refreshDetail(); },
  option: (id) => {
    if (!['defaultAuto', 'largeText', 'highContrast', 'hotkeys', 'narration'].includes(id)) return;
    settings[id] = !settings[id];
    if (id === 'narration' && !settings.narration) voice.stop();
    changedSettings();
    refreshDetail();
  },
  speed: (id) => {
    if (!autoSpeeds.includes(Number(id))) return;
    settings.autoSpeed = Number(id);
    changedSettings();
    refreshDetail();
  },
  'reset-prefs': () => {
    settings = { ...defaultSettings, slot: settings.slot, seenRelease: settings.seenRelease };
    updateLanguage();
    ui.manualScore = '';
    changedSettings();
    showDetail('options');
    ui.message = 'Default settings restored.';
    refreshDetail();
  },
  'score-page': (direction) => {
    ui.scorePage = Math.max(0, Math.min(5, ui.scorePage + (direction === 'next' ? 1 : -1)));
    refreshDetail();
  },
  track: (id) => {
    if (!Object.hasOwn(tracks, id)) return;
    ui.manualScore = id;
    settings.music = true;
    changedSettings();
    updateScore();
    refreshDetail();
  },
  score: () => { ui.manualScore = ''; updateScore(); refreshDetail(); },
};

function resolveTurn(action) {
  if (!game.turn(action)) return;
  const battle = game.state.battle;
  if (battle.outcome) ui.auto = false;
  nextAuto = performance.now() + 500 / settings.autoSpeed;
  game.turnCues.forEach((cue, index) => audio.cue(cue, index * 140));
  change(true);
}

function frame(time) {
  if (introDeadline && time >= introDeadline) {
    introDeadline = 0;
    finishIntro();
  }
  audio.tick();
  if (inGame && time >= nextExchangeTick) {
    nextExchangeTick = time + 1_000;
    syncExchange();
    if (dialog.open && activeDetail === 'auction') {
      const now = Date.now();
      for (const countdown of content.querySelectorAll('[data-auction-close]')) {
        countdown.textContent = Math.max(0, Math.ceil((Number(countdown.dataset.auctionClose) - now) / 1_000)) + 's remaining';
      }
    }
    const gathering = content.querySelector('[data-gather-ready]');
    if (dialog.open && activeDetail === 'job' && gathering) {
      const remaining = Math.ceil((Number(gathering.dataset.gatherReady) - Date.now()) / 1000);
      if (remaining <= 0) refreshDetail();
      else gathering.textContent = `Node replenishing. Reopens in ${remaining}s.`;
    }
  }
  if (fightInput) {
    fightInput.update();
    if (dialog.open && activeDetail === 'battle' && game.fighting()) {
      const action = Object.keys(combatActions).find((key) => fightInput.pressed(key));
      if (action) resolveTurn(action);
      else if (ui.auto && time >= nextAuto) resolveTurn(bestAction(game.state));
    }
  }
}

async function restore() {
  let timeout;
  try {
    const reads = Promise.all([bridge.state.get(settingsKey), ...saves.map((slot) => bridge.state.get(slot.key))]);
    const deadline = new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Save storage timed out')), 2200); });
    const [savedSettings, ...characters] = await Promise.race([reads, deadline]);
    const prior = savedSettings.value ?? {};
    if (Number.isInteger(prior.slot) && saves[prior.slot - 1]) settings.slot = prior.slot;
    if (releases.some((release) => release.version === prior.seenRelease)) settings.seenRelease = prior.seenRelease;
    characters.forEach(({ value }, index) => { saves[index].snapshot = value && Object.keys(value).length ? value : null; });
    const snapshot = saves[settings.slot - 1].snapshot;
    hasRun = Boolean(snapshot);
    game = new RPG(snapshot);
    if (Object.hasOwn(difficulties, prior.difficulty)) settings.difficulty = prior.difficulty;
    if (Object.hasOwn(ruleModes, prior.ruleMode)) settings.ruleMode = prior.ruleMode;
    for (const key of ['autoSave', 'music', 'effects', 'defaultAuto', 'largeText', 'highContrast', 'hotkeys', 'narration']) {
      if (typeof prior[key] === 'boolean') settings[key] = prior[key];
    }
    if (Number.isInteger(prior.volume)) settings.volume = Math.max(0, Math.min(100, prior.volume));
    if (autoSpeeds.includes(prior.autoSpeed)) settings.autoSpeed = prior.autoSpeed;
    if ([0.8, 1, 1.2].includes(prior.voiceRate)) settings.voiceRate = prior.voiceRate;
    if (Object.hasOwn(languages, prior.language)) settings.language = prior.language;
    if (Object.hasOwn(localRealms, prior.realm)) settings.realm = prior.realm;
  } catch {
    storageReady = false;
    settings.autoSave = false;
  } finally {
    clearTimeout(timeout);
  }
}

async function setArt(property, path) {
  try {
    const picture = new Image();
    picture.src = asset(path);
    await picture.decode();
    document.documentElement.style.setProperty(property, `url("${picture.src}")`);
    return true;
  } catch {
    // The stylesheet supplies an illustration fallback.
    return false;
  }
}

bridge?.expose('dashboard', () => ({
  ready, expanded, detail: dialog.open ? activeDetail : '', inGame, creating, hasRun, settings: { ...settings },
  game: structuredClone(game.state), build: build(game.state), auto: ui.auto,
  creation: creator.snapshot(),
  audio: { ...audio.info(), manual: ui.manualScore },
  turnCues: [...game.turnCues], model: { status: $('#creature-stage')?.dataset.status, angle: modelAngle },
  voice: voice.info(), boot: !$('#bootloader').hidden, intro: !$('#studio-intro').hidden, prologue: $('#prologue').hidden ? null : prologuePage,
  titleStart: $('#start-game').textContent, documentDirection: document.documentElement.dir, storageReady,
  navScroll: nav.scrollTop, profileTop: $('#profile').getBoundingClientRect().top,
  menuOverflow: nav.scrollWidth - nav.clientWidth, detailOverflow: dialog.scrollWidth - dialog.clientWidth,
  menuRange: nav.scrollHeight - nav.clientHeight, detailRange: dialog.scrollHeight - dialog.clientHeight,
  detailScroll: dialog.scrollTop, detailBounds: dialog.getBoundingClientRect().toJSON(),
  navBounds: nav.getBoundingClientRect().toJSON(), detailText: content.textContent,
  titleText: $('#title-name').innerText, notice: notice.textContent,
}));
bridge?.exposeAction('savedDashboard', async () => {
  await saveQueue;
  return {
    character: (await bridge.state.get(saves[settings.slot - 1].key)).value,
    settings: (await bridge.state.get(settingsKey)).value,
  };
});

for (const element of document.querySelectorAll('[data-icon]')) {
  element.innerHTML = icon(element.dataset.icon);
}
drawNavigation();
setArt('--scenery-art', 'assets/yggdrasil.jpg');
setArt('--portrait-art', 'assets/astrologer.jpg');
setArt('--realm-art', 'assets/realm-illustrations.jpg');
setArt('--ancestry-art', 'assets/ancestry-portraits.jpg');
setArt('--ancestry-art-ii', 'assets/ancestry-portraits-ii.jpg');
setArt('--gear-art', 'assets/starting-gear.jpg');
setArt('--system-art', 'assets/system-illustrations.jpg');
setArt('--foe-art', 'assets/bestiary-portraits.jpg');
setArt('--atlas-art', 'assets/yggdrasil-world-atlas.jpg');
for (const region of Object.keys(zones)) setArt('--hunt-' + region, `assets/hunts-${region}.jpg`);
setArt('--king-art', 'assets/unwritten-king-bestiary.jpg').then((loaded) => {
  if (!loaded) return;
  document.documentElement.style.setProperty('--king-size', 'cover');
  document.documentElement.style.setProperty('--king-position', 'center');
});
$('#boot-message').textContent = 'Restoring character saves and settings…';
$('#boot-progress').value = 2;
await restore();
updateLanguage();
audio.configure(settings);
document.body.classList.add('at-title');
updateDashboard();
ready = true;
$('#boot-progress').value = 3;
$('#bootloader').hidden = true;
$('#studio-intro').hidden = false;
if (!storageReady) announce('Save storage unavailable. You can still play this session.');
$('#skip-intro').disabled = false;
introDeadline = performance.now() + 2000;
introTimer = setTimeout(finishIntro, 2000);
startRuntime(frame, (active) => {
  if (active) nextAuto = performance.now() + 500 / settings.autoSpeed;
  else voice.stop();
  audio.setVisible(active);
});

bindVerticalScroll(nav, () => nav.scrollHeight > nav.clientHeight ? nav : $('#main'));
bindVerticalScroll(dialog);

nav.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button?.dataset.section) toggleSection(button.dataset.section);
  if (button?.dataset.detail) showDetail(button.dataset.detail);
});
$('#quickbar').addEventListener('click', (event) => {
  const destination = event.target.closest('button')?.dataset.detail;
  if (destination) showDetail(destination);
});
window.addEventListener('click', () => audio.unlock(), { capture: true });
window.addEventListener('pointerdown', (event) => { ui.keyboard = event.pointerType === 'mouse'; });
window.addEventListener('keydown', () => { ui.keyboard = true; audio.unlock(); });
content.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.fight) {
    fightInput?.simulate(button.dataset.fight, 1, 60);
    return;
  }
  const [action, id] = (button.dataset.action ?? '').split(':');
  if (Object.hasOwn(commands, action)) commands[action](id);
});
content.addEventListener('input', (event) => {
  const field = event.target.id;
  if (field === 'guild-name') ui.guildDraft = event.target.value;
  if (field === 'auction-item') ui.auctionDraft.item = event.target.value;
  if (field === 'auction-quantity') ui.auctionDraft.quantity = event.target.value;
  if (field === 'auction-price') ui.auctionDraft.price = event.target.value;
  if (event.target.id === 'reference-search') {
    ui.referenceQuery = event.target.value;
    ui.referencePage = 0;
    const caret = ui.referenceQuery.length;
    refreshDetail();
    $('#reference-search').setSelectionRange(caret, caret);
    return;
  }
  if (field === 'hunt-search') {
    ui.huntQuery = event.target.value;
    ui.huntPage = 0;
    const caret = event.target.selectionStart;
    refreshDetail();
    $('#hunt-search').setSelectionRange(caret, caret);
    return;
  }
  if (event.target.id !== 'audio-volume') return;
  settings.volume = Number(event.target.value);
  $('#volume-value').textContent = settings.volume + '%';
  audio.configure(settings);
});
content.addEventListener('change', (event) => {
  if (event.target.id === 'audio-volume') saveSettings();
});
closeDetail.addEventListener('click', () => dialog.close());
backDetail.addEventListener('click', () => {
  const previous = detailHistory.pop();
  if (previous) showDetail(previous.id, previous);
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  voice.stop();
  creatureView?.dispose();
  creatureView = null;
  detailHistory.length = 0;
  activeDetail = '';
  ui.auto = false;
  updateScore();
});
dialog.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' && event.code !== 'Escape') return;
  event.preventDefault();
  dialog.close();
});
$('#new-game').addEventListener('click', () => hasRun ? showDetail('new-game') : createCharacter());
$('#skip-intro').addEventListener('click', finishIntro);
$('#start-game').addEventListener('click', () => hasRun ? startGame() : createCharacter());
$('#prologue-back').addEventListener('click', () => { prologuePage -= 1; renderPrologue(); });
$('#prologue-next').addEventListener('click', () => {
  if (prologuePage + 1 === prologue.length) startGame(pendingCharacter);
  else { prologuePage += 1; renderPrologue(); }
});
$('#prologue-edit').addEventListener('click', () => {
  voice.stop();
  $('#prologue').hidden = true;
  $('#character-creator').hidden = false;
  creating = true;
  $('#creator-advance').focus({ preventScroll: true });
});
$('#prologue-listen').addEventListener('click', () => narrate($('#prologue-text').textContent, settings.language));
$('#prologue-stop').addEventListener('click', () => voice.stop());
$('#continue-game').addEventListener('click', () => { if (hasRun) startGame(); });
$('#title-options').addEventListener('click', () => showDetail('options'));
$('#title-saves').addEventListener('click', () => showDetail('save-slots'));
$('#title-credits').addEventListener('click', () => showDetail('credits'));
$('#profile').addEventListener('click', () => showDetail('profile'));
$('#venture').addEventListener('click', () => showDetail(game.state.battle ? 'battle' : 'journey'));
$('#realm').addEventListener('click', () => showDetail('shrine'));
$('#difficulty').addEventListener('click', () => showDetail('difficulty'));
$('#save').addEventListener('click', () => saveCharacter(true));
$('#auto-save').addEventListener('click', toggleAutoSave);
