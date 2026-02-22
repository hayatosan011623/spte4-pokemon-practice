/**
 * セーブ・ロード (localStorage)
 */

import type { GameState } from '@/game/types/GameState';

const SAVE_KEY = 'pokemon-mvp-save';

export function saveGame(state: GameState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadGame(): GameState | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(SAVE_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data) as GameState;
  } catch {
    return null;
  }
}
