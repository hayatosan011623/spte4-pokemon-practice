/**
 * StatCalc — Gen1 ステータス計算単体テスト
 *
 * 実装先: frontend/src/game/utils/StatCalc.ts
 * 計算式: pokered/engine/pokemon/stats.asm CalcStats
 */

import { describe, test, expect } from 'vitest';
import { calcHP, calcStat } from '@/game/utils/StatCalc';

describe('StatCalc: Gen1 ステータス計算', () => {
  // HP = floor((2*base + dv) * level / 100) + level + 10
  test('ゼニガメ base=44, DV=9, lv10 HP', () => {
    // floor((88+9)*10/100) + 10 + 10 = floor(9.7) + 20 = 9 + 20 = 29
    expect(calcHP(44, 9, 10)).toBe(29);
  });

  test('ゼニガメ base=44, DV=15(max), lv10 HP', () => {
    // floor((88+15)*10/100) + 20 = floor(10.3) + 20 = 30
    expect(calcHP(44, 15, 10)).toBe(30);
  });

  test('HP DV=0 lv1', () => {
    // floor((0)*1/100) + 1 + 10 = 11
    expect(calcHP(0, 0, 1)).toBe(11);
  });

  test('HP lv100 フシギバナ base=80, DV=15', () => {
    // floor((160+15)*100/100) + 100 + 10 = 175 + 110 = 285
    expect(calcHP(80, 15, 100)).toBe(285);
  });

  // Stat = floor((2*base + dv) * level / 100) + 5
  test('ゼニガメ こうげき base=48, DV=9, lv10', () => {
    // floor((96+9)*10/100) + 5 = floor(10.5) + 5 = 10 + 5 = 15
    expect(calcStat(48, 9, 10)).toBe(15);
  });

  test('ゼニガメ ぼうぎょ base=65, DV=9, lv10', () => {
    // floor((130+9)*10/100) + 5 = floor(13.9) + 5 = 13 + 5 = 18
    expect(calcStat(65, 9, 10)).toBe(18);
  });

  test('Stat DV=0 lv1 base=0', () => {
    expect(calcStat(0, 0, 1)).toBe(5);
  });

  test('Stat lv100 base=100, DV=15', () => {
    // floor((200+15)*100/100) + 5 = 215 + 5 = 220
    expect(calcStat(100, 15, 100)).toBe(220);
  });
});
