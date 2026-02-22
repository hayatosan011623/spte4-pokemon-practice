/**
 * SaveManager — セーブ・ロード 単体テスト
 *
 * 実装先: frontend/src/game/utils/SaveManager.ts
 */

import { describe, test, expect, beforeEach } from 'vitest';
import { saveGame, loadGame } from '@/game/utils/SaveManager';
import type { GameState } from '@/game/types/GameState';

// node 環境で window と localStorage をモック
// SaveManager は typeof window === 'undefined' をチェックするため window も定義する
Object.defineProperty(global, 'window', { value: global, writable: true });

const mockStore: Record<string, string> = {};
Object.defineProperty(global, 'localStorage', {
  value: {
    getItem: (key: string) => mockStore[key] ?? null,
    setItem: (key: string, val: string) => { mockStore[key] = val; },
    removeItem: (key: string) => { delete mockStore[key]; },
    clear: () => { for (const k in mockStore) delete mockStore[k]; },
  },
  writable: true,
});

// 最小限の GameState スタブ
const STUB_STATE: GameState = {
  party: [],
  mapId: 0,
  playerX: 4,
  playerY: 7,
  brockDefeated: false,
};

beforeEach(() => {
  // テストごとにストアをリセット
  for (const k in mockStore) delete mockStore[k];
});

describe('SaveManager', () => {
  test('saveGame がデータを保存する', () => {
    saveGame(STUB_STATE);
    expect(mockStore['pokemon-mvp-save']).toBeDefined();
  });

  test('loadGame が null を返す（未保存時）', () => {
    expect(loadGame()).toBeNull();
  });

  test('saveGame → loadGame のラウンドトリップ', () => {
    saveGame(STUB_STATE);
    const loaded = loadGame();
    expect(loaded).not.toBeNull();
    expect(loaded!.mapId).toBe(0);
    expect(loaded!.playerX).toBe(4);
    expect(loaded!.playerY).toBe(7);
    expect(loaded!.brockDefeated).toBe(false);
  });

  test('brockDefeated=true が保存・復元される', () => {
    saveGame({ ...STUB_STATE, brockDefeated: true });
    const loaded = loadGame();
    expect(loaded!.brockDefeated).toBe(true);
  });

  test('mapId の変更が保存される', () => {
    saveGame({ ...STUB_STATE, mapId: 12, playerX: 5, playerY: 3 });
    const loaded = loadGame();
    expect(loaded!.mapId).toBe(12);
    expect(loaded!.playerX).toBe(5);
  });
});
