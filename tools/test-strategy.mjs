// Choose actions without modifying browser state. Explore legal card sequences for this turn.
import { cardStats, currentIntent, playCard } from '../game/expedition.js';

export function bestReward(run) {
  const preference = ['prism','flash','stock','gale','lantern','sundew','sap','flint','crook','nectar','tangle','braid','mantle'];
  const pick = preference.find(id=>run.options.includes(id));
  return run.options.indexOf(pick);
}

export function bestTurn(run) {
  let best = { score:-Infinity, sequence:[] };
  const intent = currentIntent(run);
  const incoming = (intent.attack || 0) * (intent.repeat || 1);
  function search(state,sequence) {
    const {battle} = state;
    if (state.phase !== 'battle') {
      if (1000-sequence.length > best.score) best = { score:1000-sequence.length, sequence };
      return;
    }
    const damage = run.battle.enemyHp-battle.enemyHp;
    const lostHp = Math.max(0,incoming-battle.block);
    const pollen = Math.max(0,battle.pollen-(intent.cleanse || 0));
    const score = damage * 1.17 + pollen * (state.deck.some(entry=>entry.id==='prism') ? 2.7 : 2.2)
      - lostHp * (lostHp >= state.hp ? 100 : state.hp < 29 ? 2.1 : 1.45) - sequence.length*.04;
    if (score > best.score) best = { score, sequence };
    if (sequence.length >= 6) return;
    const seen = new Set();
    for (const [index,entry] of battle.hand.entries()) {
      const key = entry.id + Number(entry.up);
      if (seen.has(key) || cardStats(entry).cost > battle.energy) continue;
      seen.add(key);
      const next = structuredClone(state);
      playCard(next,index);
      search(next,[...sequence,index]);
    }
  }
  search(run,[]);
  return best.sequence;
}
