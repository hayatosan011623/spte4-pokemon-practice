/**
 * SPEC-BATTLE-004: 経験値・レベルアップ — 単体テスト
 *
 * 実装先: frontend/src/game/systems/ExperienceSystem.ts
 * pokered 出典: engine/battle/experience.asm, data/growth_rates.asm
 */

import { describe, test, expect } from 'vitest';
import { gainExperience, expForLevel, levelFromExp } from '@/game/systems/ExperienceSystem';

describe('SPEC-BATTLE-004: 経験値・レベルアップ', () => {
  // AC-1: フシギダネ(baseExp=64) LV10 野生 → floor(64*10/7) = 91
  test('AC-1: baseExp=64, level=10, 野生, 自分のポケモン → 91', () => {
    expect(gainExperience({
      baseExp: 64,
      enemyLevel: 10,
      isTrainerBattle: false,
      isTradedMon: false,
    })).toBe(91);
  });

  // AC-2: AC-1 + トレーナーバトル → floor(91 + floor(91/2)) = 136
  test('AC-2: baseExp=64, level=10, トレーナーバトル → 136', () => {
    expect(gainExperience({
      baseExp: 64,
      enemyLevel: 10,
      isTrainerBattle: true,
      isTradedMon: false,
    })).toBe(136);
  });

  // AC-3: AC-2 + 交換ポケモン → floor(136 + floor(136/2)) = 204
  test('AC-3: baseExp=64, level=10, トレーナー+交換 → 204', () => {
    expect(gainExperience({
      baseExp: 64,
      enemyLevel: 10,
      isTrainerBattle: true,
      isTradedMon: true,
    })).toBe(204);
  });

  // AC-4: Medium Slow lv5 → 6*125/5 - 15*25 + 100*5 - 140 = 150-375+500-140 = 135
  test('AC-4: Medium Slow lv5 → 135', () => {
    expect(expForLevel(5, 'medium_slow')).toBe(135);
  });

  // AC-5: Medium Fast lv1 → 1, lv100 → 1,000,000
  test('AC-5: Medium Fast lv1 → 1', () => {
    expect(expForLevel(1, 'medium_fast')).toBe(1);
  });

  test('AC-5: Medium Fast lv100 → 1,000,000', () => {
    expect(expForLevel(100, 'medium_fast')).toBe(1_000_000);
  });

  // AC-6: Fast lv100 → floor(4*1,000,000/5) = 800,000
  test('AC-6: Fast lv100 → 800,000', () => {
    expect(expForLevel(100, 'fast')).toBe(800_000);
  });

  // AC-7: Slow lv100 → floor(5*1,000,000/4) = 1,250,000
  test('AC-7: Slow lv100 → 1,250,000', () => {
    expect(expForLevel(100, 'slow')).toBe(1_250_000);
  });

  // AC-8: levelFromExp(1,000,000, 'medium_fast') = 100
  test('AC-8: levelFromExp(1,000,000, medium_fast) → 100', () => {
    expect(levelFromExp(1_000_000, 'medium_fast')).toBe(100);
  });

  // lv1 の値は pokered の多項式に従う（pokered 正仕様）
  // medium_fast=1, slow=1, fast=0, slightly_fast=-20, slightly_slow=-50, medium_slow=-54
  test('lv1 の経験値が pokered 多項式と一致', () => {
    expect(expForLevel(1, 'medium_fast')).toBe(1);   // 1³ = 1
    expect(expForLevel(1, 'slow')).toBe(1);            // floor(5/4) = 1
    expect(expForLevel(1, 'fast')).toBe(0);            // floor(4/5) = 0
    expect(expForLevel(1, 'slightly_fast')).toBe(-20); // floor(0.75+10-30) = -20
  });

  // levelFromExp: 経験値0 → レベル1
  test('levelFromExp(0, medium_fast) → 1', () => {
    expect(levelFromExp(0, 'medium_fast')).toBe(1);
  });
});
