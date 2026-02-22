/**
 * SPEC-GEN2-001: Dark/Steel タイプ＋タイプ相性更新 — 単体テスト
 *
 * 実装先: frontend/src/game/systems/TypeChart.ts
 * データ: frontend/src/game/data/type-chart-gen2.json
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { getEffectiveness, setGeneration } from '@/game/systems/TypeChart';

describe('SPEC-GEN2-001: Dark/Steel タイプ相性', () => {
  beforeAll(() => {
    setGeneration(2);
  });

  // AC-1: Dark→Psychic = 2.0
  test('AC-1: あく→エスパー = 2.0', () => {
    expect(getEffectiveness('dark', ['psychic'])).toBe(2.0);
  });

  // AC-2: Steel→Ice = 2.0（はがねで氷をくだく）
  test('AC-2: はがね→こおり = 2.0', () => {
    expect(getEffectiveness('steel', ['ice'])).toBe(2.0);
  });

  // AC-3: Psychic→Dark = 0.0（エスパーはあくに無効）
  test('AC-3: エスパー→あく = 0.0', () => {
    expect(getEffectiveness('psychic', ['dark'])).toBe(0.0);
  });

  // AC-4: Fighting→Dark = 2.0
  test('AC-4: かくとう→あく = 2.0', () => {
    expect(getEffectiveness('fighting', ['dark'])).toBe(2.0);
  });

  // AC-5: Fire→Steel = 2.0
  test('AC-5: ほのお→はがね = 2.0', () => {
    expect(getEffectiveness('fire', ['steel'])).toBe(2.0);
  });

  // AC-6: Poison→Steel = 0.0（どくははがねに無効）
  test('AC-6: どく→はがね = 0.0', () => {
    expect(getEffectiveness('poison', ['steel'])).toBe(0.0);
  });

  // AC-7: Ghost→Psychic = 2.0（Gen1バグ修正: 0.0→2.0）
  test('AC-7: ゴースト→エスパー = 2.0（Gen1バグ修正）', () => {
    expect(getEffectiveness('ghost', ['psychic'])).toBe(2.0);
  });

  // AC-8: Ghost→Normal = 0.0（Gen2でも無効のまま）
  test('AC-8: ゴースト→ノーマル = 0.0', () => {
    expect(getEffectiveness('ghost', ['normal'])).toBe(0.0);
  });

  // デュアルタイプテスト
  test('EDGE: あく→エスパー/ゴースト（デュアル）= 4.0', () => {
    expect(getEffectiveness('dark', ['psychic', 'ghost'])).toBe(4.0);
  });

  test('EDGE: かくとう→はがね/いわ（デュアル）= 4.0', () => {
    expect(getEffectiveness('fighting', ['steel', 'rock'])).toBe(4.0);
  });

  // ハガネールへの相性（steel/ground）
  test('EDGE: ほのお→はがね/じめん = 2.0×0.5 = 1.0', () => {
    // fire→steel=2.0, fire→ground はテーブルにない(1.0) → 2.0 …
    // 実際にはfire→groundは1.0 → 2.0
    const eff = getEffectiveness('fire', ['steel', 'ground']);
    expect(eff).toBe(2.0);
  });

  test('EDGE: みず→はがね/じめん = 1.0×2.0 = 2.0', () => {
    // water→steel=1.0(等倍), water→ground=2.0 → 2.0
    const eff = getEffectiveness('water', ['steel', 'ground']);
    expect(eff).toBe(2.0);
  });

  // Gen1から継続する基本相性がGen2でも正しいことを確認
  test('COMPAT: みず→ほのお = 2.0（Gen1互換）', () => {
    expect(getEffectiveness('water', ['fire'])).toBe(2.0);
  });

  test('COMPAT: でんき→じめん = 0.0（Gen1互換）', () => {
    expect(getEffectiveness('electric', ['ground'])).toBe(0.0);
  });
});

describe('SPEC-GEN2-001: Gen1モード互換性', () => {
  test('Gen1モードでゴースト→エスパー = 0.0（Gen1バグ維持）', () => {
    setGeneration(1);
    expect(getEffectiveness('ghost', ['psychic'])).toBe(0.0);
    // 元に戻す
    setGeneration(2);
  });
});
