/**
 * SPEC-BATTLE-002: タイプ相性 — 単体テスト
 *
 * 実装先: frontend/src/game/systems/TypeChart.ts
 * データ: frontend/src/game/data/type-chart.json
 *
 * ⚠️ このテストファイルは RED 状態が正しい（実装未存在）
 *
 * pokered 出典: data/types/type_matchups.asm — TypeEffects テーブル
 * 解析結果: legacy/analysis/ANALYSIS-TYPE-effectiveness.md
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { getEffectiveness, setGeneration } from '@/game/systems/TypeChart';
import type { PokemonType } from '@/game/types/Pokemon';

describe('SPEC-BATTLE-002: タイプ相性（Gen1モード）', () => {
  beforeAll(() => {
    setGeneration(1);
  });
  // AC-1: 水→炎 = 2.0（こうかばつぐん）
  test('AC-1: 水→炎 = 2.0', () => {
    expect(getEffectiveness('water', ['fire'])).toBe(2.0);
  });

  // AC-2: 炎→水 = 0.5（いまひとつ）
  test('AC-2: 炎→水 = 0.5', () => {
    expect(getEffectiveness('fire', ['water'])).toBe(0.5);
  });

  // AC-3: ノーマル→ゴースト = 0.0（効果がない）
  test('AC-3: ノーマル→ゴースト = 0.0（効果がない）', () => {
    expect(getEffectiveness('normal', ['ghost'])).toBe(0.0);
  });

  // AC-4: ゴースト→ノーマル = 0.0（Gen1 バグ仕様の再現）
  // pokered: GHOST, NORMAL, NO_EFFECT （本来は1.0のはずが誤りで0.0）
  test('AC-4: ゴースト→ノーマル = 0.0（Gen1バグ仕様の再現）', () => {
    expect(getEffectiveness('ghost', ['normal'])).toBe(0.0);
  });

  // AC-5: 水→岩/地面（デュアルタイプ）= 4.0（2.0 × 2.0）
  test('AC-5: 水→岩/地面（デュアル）= 4.0', () => {
    expect(getEffectiveness('water', ['rock', 'ground'])).toBe(4.0);
  });

  // AC-6: 電気→水/飛行（デュアルタイプ）= 4.0（2.0 × 2.0）
  test('AC-6: 電気→水/飛行（デュアル）= 4.0', () => {
    expect(getEffectiveness('electric', ['water', 'flying'])).toBe(4.0);
  });

  // AC-7: 地面→飛行 = 0.0
  test('AC-7: 地面→飛行 = 0.0（NO_EFFECT）', () => {
    expect(getEffectiveness('ground', ['flying'])).toBe(0.0);
  });

  // 追加: ゴースト→エスパー = 0.0（Gen1 バグ仕様、本来は 2.0）
  // pokered: GHOST, PSYCHIC_TYPE, NO_EFFECT
  test('EDGE: ゴースト→エスパー = 0.0（Gen1バグ仕様。本来×2.0）', () => {
    expect(getEffectiveness('ghost', ['psychic'])).toBe(0.0);
  });

  // デュアルタイプで片方無効 → 全体が 0.0
  test('EDGE: デュアルタイプで片方 NO_EFFECT → 全体 0.0', () => {
    // ノーマル→ゴースト/ドラゴン: NO_EFFECT × 0.5 = 0.0
    expect(getEffectiveness('normal', ['ghost', 'dragon'])).toBe(0.0);
  });

  // 通常（テーブルにないもの） = 1.0
  test('EDGE: テーブルに存在しない組み合わせ → 1.0（デフォルト）', () => {
    // ノーマル→ノーマル: テーブルになし → 1.0
    expect(getEffectiveness('normal', ['normal'])).toBe(1.0);
  });

  // 0.25x の組み合わせ（いまひとつ × いまひとつ）
  test('EDGE: いまひとつ×いまひとつ = 0.25', () => {
    // 炎→水/岩: 炎→水=0.5, 炎→岩=0.5 → 0.25
    expect(getEffectiveness('fire', ['water', 'rock'])).toBe(0.25);
  });
});
