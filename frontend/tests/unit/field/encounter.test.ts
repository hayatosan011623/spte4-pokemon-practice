/**
 * SPEC-FIELD-001: エンカウント判定 — 単体テスト
 *
 * 実装先: frontend/src/game/systems/EncounterSystem.ts
 * pokered 出典: engine/battle/wild_encounters.asm — TryDoWildEncounter
 */

import { describe, test, expect } from 'vitest';
import { tryEncounter, selectSlotIndex } from '@/game/systems/EncounterSystem';

const SAMPLE_SLOTS = Array.from({ length: 10 }, (_, i) => ({
  level: 10 + i,
  speciesId: i + 1,
}));

const SAMPLE_MAP_WILD = {
  grassRate: 25,
  waterRate: 0,
  grassSlots: SAMPLE_SLOTS,
  waterSlots: SAMPLE_SLOTS,
};

describe('SPEC-FIELD-001: エンカウント判定', () => {
  // AC-1: rate=0 → 常に encountered=false
  test('AC-1: grassRate=0 → encountered=false', () => {
    const result = tryEncounter({
      mapWild: { ...SAMPLE_MAP_WILD, grassRate: 0 },
      isWaterTile: false,
      repelActive: false,
      partyLeaderLevel: 5,
      rand1: 0,
      rand2: 0,
    });
    expect(result.encountered).toBe(false);
  });

  // AC-2: rand1=0, rate=25 → rand1 < rate → 遭遇判定へ
  test('AC-2: rand1=0 < rate=25 → 遭遇する', () => {
    const result = tryEncounter({
      mapWild: SAMPLE_MAP_WILD,
      isWaterTile: false,
      repelActive: false,
      partyLeaderLevel: 5,
      rand1: 0,
      rand2: 0,
    });
    expect(result.encountered).toBe(true);
  });

  // AC-3: rand1=25 >= rate=25 → encountered=false
  test('AC-3: rand1=25 >= rate=25 → encountered=false', () => {
    const result = tryEncounter({
      mapWild: SAMPLE_MAP_WILD,
      isWaterTile: false,
      repelActive: false,
      partyLeaderLevel: 5,
      rand1: 25,
      rand2: 0,
    });
    expect(result.encountered).toBe(false);
  });

  // AC-4: rand2=0 → slotIndex=0（cumulative=51 > 0）
  test('AC-4: rand2=0 → slotIndex=0', () => {
    expect(selectSlotIndex(0)).toBe(0);
  });

  // AC-5: rand2=50 → slotIndex=0（cumulative=51 > 50）
  test('AC-5: rand2=50 → slotIndex=0', () => {
    expect(selectSlotIndex(50)).toBe(0);
  });

  // AC-6: rand2=51 → slotIndex=1（cumulative=102 > 51）
  test('AC-6: rand2=51 → slotIndex=1', () => {
    expect(selectSlotIndex(51)).toBe(1);
  });

  // AC-7: repelActive, partyLeader=10, slot.level=5 → false
  test('AC-7: リピエル中 wild.level < leader → encountered=false', () => {
    const result = tryEncounter({
      mapWild: {
        ...SAMPLE_MAP_WILD,
        grassSlots: [{ level: 5, speciesId: 1 }, ...SAMPLE_SLOTS.slice(1)],
      },
      isWaterTile: false,
      repelActive: true,
      partyLeaderLevel: 10,
      rand1: 0,
      rand2: 0,
    });
    expect(result.encountered).toBe(false);
  });

  // AC-8: repelActive, partyLeader=5, slot.level=5 → true（level >= leader は通る）
  test('AC-8: リピエル中 wild.level === leader → encountered=true', () => {
    const result = tryEncounter({
      mapWild: {
        ...SAMPLE_MAP_WILD,
        grassSlots: [{ level: 5, speciesId: 1 }, ...SAMPLE_SLOTS.slice(1)],
      },
      isWaterTile: false,
      repelActive: true,
      partyLeaderLevel: 5,
      rand1: 0,
      rand2: 0,
    });
    expect(result.encountered).toBe(true);
  });

  // AC-9: rand2=255 → slotIndex=9（最後のスロット）
  test('AC-9: rand2=255 → slotIndex=9', () => {
    expect(selectSlotIndex(255)).toBe(9);
  });

  // 水タイルでも同様に判定
  test('水タイル: waterRate > 0 → 遭遇する', () => {
    const result = tryEncounter({
      mapWild: { ...SAMPLE_MAP_WILD, waterRate: 25, grassRate: 0 },
      isWaterTile: true,
      repelActive: false,
      partyLeaderLevel: 5,
      rand1: 0,
      rand2: 0,
    });
    expect(result.encountered).toBe(true);
  });
});
