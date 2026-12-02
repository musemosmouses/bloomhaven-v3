// BLOOMHAVEN v3 — the three festival quests. A ribbon above the garden
// shows each quest with a tick when it is done; finishing all three is the
// heart of the festival score.

import { TUNING } from './config.js';

export const QUEST_DEFS = [
  {
    id: 'sunflowers',
    text: 'Grow 6 Sunflowers before Day 14',
    check(state) { return state.stats.sunflowers >= 6 && state.day <= 14; },
    progress(state) { return `${Math.min(6, state.stats.sunflowers)}/6 Sunflowers`; },
  },
  {
    id: 'pumpkins',
    text: 'Harvest 10 Pumpkins',
    check(state) { return state.stats.pumpkins >= 10; },
    progress(state) { return `${Math.min(10, state.stats.pumpkins)}/10 Pumpkins`; },
  },
  {
    id: 'coins',
    text: 'Hold 500 coins at once',
    check(state) { return state.stats.peakCoins >= 500; },
    progress(state) { return `${Math.min(500, state.stats.peakCoins)}/500 coins`; },
  },
];

export function questsDone(state) {
  return state.quests.filter((q) => q.done).length;
}

export function updateQuests(state) {
  for (let i = 0; i < QUEST_DEFS.length; i++) {
    if (!state.quests[i].done && QUEST_DEFS[i].check(state)) {
      state.quests[i].done = true;
      state.message = `Quest complete: ${QUEST_DEFS[i].text}!`;
      state.messageT = 180;
    }
  }
}


