/**
 * SPEC-GEN2-002: とくこう・とくぼう分離 — 単体テスト
 *
 * 実装先:
 *   frontend/src/game/utils/PokemonFactory.ts
 *   frontend/src/game/types/GameState.ts
 */

import { describe, test, expect } from 'vitest';
import { makeBattleMon, getSpecies } from '@/game/utils/PokemonFactory';
import type { BattleMove } from '@/game/types/GameState';

const tackle: BattleMove = {
  id: 33, name: 'Tackle', nameJa: 'たいあたり',
  power: 35, type: 'normal', accuracy: 100, pp: 35, currentPp: 35,
};

describe('SPEC-GEN2-002: とくこう・とくぼう分離', () => {
  // AC-1: Gen1ポケモン（ゼニガメ）の specialAttack === specialDefense === special (50)
  test('AC-1: ゼニガメ(id=7) specialAttack === specialDefense === special', () => {
    const mon = makeBattleMon(7, 10, [tackle], 'medium_slow', 8);
    // Gen1: special=50, specialAttack/Defense は同じ値になるはず
    expect(mon.specialAttack).toBe(mon.special);
    expect(mon.specialDefense).toBe(mon.special);
  });

  // AC-2: Gen2ポケモン（チコリータ）で specialAttack (49) ≠ specialDefense (65)
  test('AC-2: チコリータ(id=152) specialAttack ≠ specialDefense', () => {
    const species = getSpecies(152);
    expect(species.baseStats.specialAttack).toBe(49);
    expect(species.baseStats.specialDefense).toBe(65);

    const mon = makeBattleMon(152, 10, [tackle], 'medium_slow', 8);
    // 種族値が異なるので実ステータスも異なる
    expect(mon.specialAttack).not.toBe(mon.specialDefense);
  });

  // AC-3/AC-4 はダメージ計算のテスト（BattleScene内の統合テスト）
  // ここでは BattleMon がフィールドを持つことを確認
  test('AC-3/4: BattleMon に specialAttack, specialDefense フィールドが存在', () => {
    const mon = makeBattleMon(152, 10, [tackle], 'medium_slow', 8);
    expect(typeof mon.specialAttack).toBe('number');
    expect(typeof mon.specialDefense).toBe('number');
    expect(mon.specialAttack).toBeGreaterThan(0);
    expect(mon.specialDefense).toBeGreaterThan(0);
  });

  // AC-5: 物理技は attack/defense を使用（構造確認）
  test('AC-5: BattleMon は attack, defense フィールドを持つ（変更なし）', () => {
    const mon = makeBattleMon(152, 10, [tackle], 'medium_slow', 8);
    expect(typeof mon.attack).toBe('number');
    expect(typeof mon.defense).toBe('number');
    expect(mon.attack).toBeGreaterThan(0);
    expect(mon.defense).toBeGreaterThan(0);
  });

  // Gen1ポケモンの後方互換性: special フィールドも引き続き存在
  test('COMPAT: Gen1ポケモンは special フィールドを引き続き持つ', () => {
    const mon = makeBattleMon(7, 10, [tackle], 'medium_slow', 8);
    expect(typeof mon.special).toBe('number');
    expect(mon.special).toBeGreaterThan(0);
  });

  // ハッサム (id=212): specialAttack(55) ≠ specialDefense(80)
  test('SPEC-GEN2-003 AC-4: ハッサム(id=212) specialAttack≠specialDefense', () => {
    const species = getSpecies(212);
    expect(species.baseStats.specialAttack).toBe(55);
    expect(species.baseStats.specialDefense).toBe(80);

    const mon = makeBattleMon(212, 50, [tackle], 'medium_fast', 8);
    expect(mon.specialAttack).not.toBe(mon.specialDefense);
  });
});
