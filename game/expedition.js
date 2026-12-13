// Generate the room graph and advance a seeded expedition.
import { cards, enemies, relics, rewardPool, starter } from './catalog.js';

export const MAX_HP = 66;
export const DEFAULT_SEED = 27134;

export function randomIndex(run, count) {
  run.random = (Math.imul(run.random, 1664525) + 1013904223) >>> 0;
  return Math.floor(run.random / 4294967296 * count);
}

export function shuffle(run, items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const other = randomIndex(run, i + 1);
    [result[i], result[other]] = [result[other], result[i]];
  }
  return result;
}

function makeMap(run) {
  const scouts = shuffle(run, ['lace','husker','spider']);
  const wardens = shuffle(run, ['beetle','orchid']);
  const rooms = [
    ['gate',0,1,'fight','mite',['left','right']],
    ['left',1,0,'fight',scouts[0],['warden','restore']],
    ['right',1,2,'fight',scouts[1],['restore','specimen']],
    ['warden',2,0,'elite',wardens[0],['middle','shelf']],
    ['restore',2,1,'rest',null,['middle','shelf']],
    ['specimen',2,2,'cache',null,['shelf','lower']],
    ['middle',3,0,'fight',scouts[2],['atrium','forge']],
    ['shelf',3,1,'fight',scouts[0],['atrium','forge']],
    ['lower',3,2,'elite',wardens[1],['forge']],
    ['atrium',4,0,'elite',wardens[1],['heart']],
    ['forge',4,2,'rest',null,['heart']],
    ['heart',5,1,'boss','bishop',[]]
  ];
  return rooms.map(([id, depth, lane, kind, enemy, exits]) => ({id, depth, lane, kind, enemy, exits}));
}

export function newRun(seed, curatedOpening = false) {
  const run = {
    seed, curatedOpening, random:seed, hp:MAX_HP, deck:starter.map(id => ({id,up:false})),
    relics:[], path:[], cleared:[], log:[], tally:{ cards:0, turns:0, battles:0, elites:0, damage:0 }
  };
  run.map = makeMap(run);
  enterRoom(run, 'gate');
  return run;
}

export function roomOf(run) {
  return run.map.find(room => room.id === run.path.at(-1));
}

export function addLog(run, line) {
  run.log = [line, ...run.log].slice(0, 20);
}

function relicOptions(run) {
  return shuffle(run, Object.keys(relics).filter(id => !run.relics.includes(id))).slice(0,2);
}

export function enterRoom(run, id) {
  if (run.path.length && (run.phase !== 'map' || !roomOf(run).exits.includes(id))) return;
  run.path.push(id);
  const room = roomOf(run);
  run.log = [];
  if (!room.enemy) {
    run.battle = null;
    run.phase = room.kind;
    if (room.kind === 'cache') run.options = relicOptions(run);
    return;
  }
  const enemy = enemies[room.enemy];
  const opening = run.curatedOpening && id === 'gate';
  run.battle = {
    turn:0, enemyHp:enemy.hp, enemyBlock:0, pollen:run.relics.includes('comb') ? 3 : 0,
    block:0, draw:opening ? [...run.deck] : shuffle(run, run.deck), hand:[], discard:[], lensUsed:false
  };
  run.phase = 'battle';
  beginTurn(run);
  addLog(run, `${enemy.name} prepares ${intentText(currentIntent(run))}.`);
}

export function drawCards(run, number) {
  const battle = run.battle;
  for (let i = 0; i < number && battle.hand.length < 8; i++) {
    if (!battle.draw.length) {
      battle.draw = shuffle(run, battle.discard);
      battle.discard = [];
    }
    if (!battle.draw.length) break;
    battle.hand.push(battle.draw.shift());
  }
}

function beginTurn(run) {
  const battle = run.battle;
  const bell = battle.turn === 0 && run.relics.includes('bell');
  battle.maxEnergy = bell ? 4 : 3;
  battle.energy = battle.maxEnergy;
  battle.turn++;
  battle.lensUsed = false;
  battle.block = 0;
  run.tally.turns++;
  drawCards(run, bell ? 6 : 5);
}

export function currentIntent(run) {
  const battle = run.battle;
  const enemy = enemies[roomOf(run).enemy];
  const moves = battle.enraged ? enemy.fierce : enemy.moves;
  return moves[(battle.turn - 1) % moves.length];
}

export function intentText(intent) {
  const values = [];
  if (intent.attack) values.push(intent.repeat ? `${intent.attack} × ${intent.repeat} damage` : `${intent.attack} damage`);
  if (intent.block) values.push(`${intent.block} block`);
  if (intent.cleanse) values.push(`shed ${intent.cleanse} Pollen`);
  return values.join(' + ');
}

export function cardStats(entry) {
  const original = cards[entry.id];
  if (!entry.up) return original;
  const card = { ...original, name:`${original.name}+` };
  if (card.hit) card.hit += 3;
  if (card.guard) card.guard += 3;
  if (card.pollen) card.pollen += 1;
  if (card.harvest) card.harvest += 1;
  return card;
}

export function previewHit(run, card) {
  const battle = run.battle;
  const bonus = card.kind === 'Strike' && run.relics.includes('amber') && !battle.lensUsed ? 4 : 0;
  const raw = (card.hit || 0) + battle.pollen * (card.harvest || 0) + bonus;
  return { raw, damage:Math.max(0, raw - battle.enemyBlock) };
}

export function playCard(run, index) {
  if (run.phase !== 'battle') return;
  const battle = run.battle;
  const entry = battle.hand[index];
  if (!entry) return;
  const card = cardStats(entry);
  if (card.cost > battle.energy) return { kind:'denied', message:'Insufficient energy' };
  battle.hand.splice(index, 1);
  battle.energy -= card.cost;
  run.tally.cards++;

  const { raw, damage } = previewHit(run, card);
  if (card.kind === 'Strike') battle.lensUsed = true;
  battle.enemyHp = Math.max(0, battle.enemyHp - damage);
  battle.enemyBlock = Math.max(0, battle.enemyBlock - raw);
  if (card.harvest) battle.pollen = 0;
  battle.pollen = Math.min(12, battle.pollen + (card.pollen || 0));
  battle.block += card.guard || 0;
  run.tally.damage += damage;
  drawCards(run, card.draw || 0);
  battle.discard.push(entry);

  const message = damage ? `−${damage}` : card.guard ? `+${card.guard} block` : card.pollen ? `+${card.pollen} Pollen` : raw ? 'Blocked' : 'Draw';
  addLog(run, `${card.name} · ${message}`);
  if (!battle.enemyHp) finishBattle(run);
  return { kind:raw ? 'hit' : 'grow', message };
}

export function endTurn(run) {
  if (run.phase !== 'battle') return;
  const battle = run.battle;
  const intent = currentIntent(run);
  const incoming = (intent.attack || 0) * (intent.repeat || 1);
  const damage = Math.max(0, incoming - battle.block);
  run.hp = Math.max(0, run.hp - damage);
  addLog(run, `${intent.label} · ${damage ? `${damage} vitality lost` : intentText(intent)}`);
  if (!run.hp) {
    run.phase = 'lost';
    return { kind:'fall', message:'Expedition lost' };
  }
  battle.enemyBlock = intent.block || 0;
  battle.pollen = Math.max(0, battle.pollen - (intent.cleanse || 0));
  // Phase changes only after the already-telegraphed move.
  if (roomOf(run).kind === 'boss' && battle.enemyHp <= 57 && !battle.enraged) {
    battle.enraged = true;
    addLog(run, 'The Regent enters Royal Fury.');
  }
  battle.discard.push(...battle.hand);
  battle.hand = [];
  beginTurn(run);
  return { kind:'turn', message:damage ? `−${damage} vitality` : `Turn ${battle.turn}` };
}

function finishBattle(run) {
  const room = roomOf(run);
  run.cleared.push(room.id);
  run.tally.battles++;
  if (room.kind === 'elite') run.tally.elites++;
  run.hp = Math.min(MAX_HP, run.hp + (run.relics.includes('moss') ? 12 : 4));
  if (room.kind === 'boss') {
    run.phase = 'won';
    return;
  }
  run.options = shuffle(run, rewardPool).slice(0,3);
  run.phase = 'reward';
}

export function chooseReward(run, index) {
  if (run.phase !== 'reward') return;
  if (run.options[index]) run.deck.push({id:run.options[index],up:false});
  if (roomOf(run).kind === 'elite') {
    run.options = relicOptions(run);
    if (run.options.length) {
      run.phase = 'relic';
      return;
    }
  }
  run.phase = 'map';
}

export function takeRelic(run, index) {
  if (!['cache','relic'].includes(run.phase) || !run.options[index]) return;
  run.relics.push(run.options[index]);
  completeServiceRoom(run);
}

export function useRest(run, index) {
  if (run.phase !== 'rest') return;
  if (index < 0) run.hp = Math.min(MAX_HP, run.hp + 18);
  else {
    if (!run.deck[index] || run.deck[index].up) return;
    run.deck[index].up = true;
  }
  completeServiceRoom(run);
}

function completeServiceRoom(run) {
  const id = roomOf(run).id;
  if (!run.cleared.includes(id)) run.cleared.push(id);
  run.phase = 'map';
}
