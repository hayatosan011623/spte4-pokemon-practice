/**
 * SPEC-BATTLE-002: タイプ相性 — 現新テスト（pokered 突合）
 *
 * pokered の data/types/type_matchups.asm (TypeEffects テーブル) と
 * TypeChart 実装を完全突合する。
 *
 * ⚠️ このテストファイルは RED 状態が正しい（実装未存在）
 *
 * 解析結果: legacy/analysis/ANALYSIS-TYPE-effectiveness.md
 */

import { describe, test, expect, beforeAll } from 'vitest';
import { getEffectiveness, setGeneration } from '@/game/systems/TypeChart';
import type { PokemonType } from '@/game/types/Pokemon';

// pokered data/types/type_matchups.asm TypeEffects テーブルの全82エントリ
// SUPER_EFFECTIVE=2.0, NOT_VERY_EFFECTIVE=0.5, NO_EFFECT=0.0
// (デフォルト/テーブルに存在しない組み合わせ = 1.0)
const POKERED_TYPE_EFFECTS: Array<{
  attacker: PokemonType;
  defender: PokemonType;
  effectiveness: number;
}> = [
  { attacker: 'water', defender: 'fire', effectiveness: 2.0 },
  { attacker: 'fire', defender: 'grass', effectiveness: 2.0 },
  { attacker: 'fire', defender: 'ice', effectiveness: 2.0 },
  { attacker: 'grass', defender: 'water', effectiveness: 2.0 },
  { attacker: 'electric', defender: 'water', effectiveness: 2.0 },
  { attacker: 'water', defender: 'rock', effectiveness: 2.0 },
  { attacker: 'ground', defender: 'flying', effectiveness: 0.0 },
  { attacker: 'water', defender: 'water', effectiveness: 0.5 },
  { attacker: 'fire', defender: 'fire', effectiveness: 0.5 },
  { attacker: 'electric', defender: 'electric', effectiveness: 0.5 },
  { attacker: 'ice', defender: 'ice', effectiveness: 0.5 },
  { attacker: 'grass', defender: 'grass', effectiveness: 0.5 },
  { attacker: 'psychic', defender: 'psychic', effectiveness: 0.5 },
  { attacker: 'fire', defender: 'water', effectiveness: 0.5 },
  { attacker: 'grass', defender: 'fire', effectiveness: 0.5 },
  { attacker: 'water', defender: 'grass', effectiveness: 0.5 },
  { attacker: 'electric', defender: 'grass', effectiveness: 0.5 },
  { attacker: 'normal', defender: 'rock', effectiveness: 0.5 },
  { attacker: 'normal', defender: 'ghost', effectiveness: 0.0 },
  { attacker: 'ghost', defender: 'ghost', effectiveness: 2.0 },
  { attacker: 'fire', defender: 'bug', effectiveness: 2.0 },
  { attacker: 'fire', defender: 'rock', effectiveness: 0.5 },
  { attacker: 'water', defender: 'ground', effectiveness: 2.0 },
  { attacker: 'electric', defender: 'ground', effectiveness: 0.0 },
  { attacker: 'electric', defender: 'flying', effectiveness: 2.0 },
  { attacker: 'grass', defender: 'ground', effectiveness: 2.0 },
  { attacker: 'grass', defender: 'bug', effectiveness: 0.5 },
  { attacker: 'grass', defender: 'poison', effectiveness: 0.5 },
  { attacker: 'grass', defender: 'rock', effectiveness: 2.0 },
  { attacker: 'grass', defender: 'flying', effectiveness: 0.5 },
  { attacker: 'ice', defender: 'water', effectiveness: 0.5 },
  { attacker: 'ice', defender: 'grass', effectiveness: 2.0 },
  { attacker: 'ice', defender: 'ground', effectiveness: 2.0 },
  { attacker: 'ice', defender: 'flying', effectiveness: 2.0 },
  { attacker: 'fighting', defender: 'normal', effectiveness: 2.0 },
  { attacker: 'fighting', defender: 'poison', effectiveness: 0.5 },
  { attacker: 'fighting', defender: 'flying', effectiveness: 0.5 },
  { attacker: 'fighting', defender: 'psychic', effectiveness: 0.5 },
  { attacker: 'fighting', defender: 'bug', effectiveness: 0.5 },
  { attacker: 'fighting', defender: 'rock', effectiveness: 2.0 },
  { attacker: 'fighting', defender: 'ice', effectiveness: 2.0 },
  { attacker: 'fighting', defender: 'ghost', effectiveness: 0.0 },
  { attacker: 'poison', defender: 'grass', effectiveness: 2.0 },
  { attacker: 'poison', defender: 'poison', effectiveness: 0.5 },
  { attacker: 'poison', defender: 'ground', effectiveness: 0.5 },
  { attacker: 'poison', defender: 'bug', effectiveness: 2.0 },
  { attacker: 'poison', defender: 'rock', effectiveness: 0.5 },
  { attacker: 'poison', defender: 'ghost', effectiveness: 0.5 },
  { attacker: 'ground', defender: 'fire', effectiveness: 2.0 },
  { attacker: 'ground', defender: 'electric', effectiveness: 2.0 },
  { attacker: 'ground', defender: 'grass', effectiveness: 0.5 },
  { attacker: 'ground', defender: 'bug', effectiveness: 0.5 },
  { attacker: 'ground', defender: 'rock', effectiveness: 2.0 },
  { attacker: 'ground', defender: 'poison', effectiveness: 2.0 },
  { attacker: 'flying', defender: 'electric', effectiveness: 0.5 },
  { attacker: 'flying', defender: 'fighting', effectiveness: 2.0 },
  { attacker: 'flying', defender: 'bug', effectiveness: 2.0 },
  { attacker: 'flying', defender: 'grass', effectiveness: 2.0 },
  { attacker: 'flying', defender: 'rock', effectiveness: 0.5 },
  { attacker: 'psychic', defender: 'fighting', effectiveness: 2.0 },
  { attacker: 'psychic', defender: 'poison', effectiveness: 2.0 },
  { attacker: 'bug', defender: 'fire', effectiveness: 0.5 },
  { attacker: 'bug', defender: 'grass', effectiveness: 2.0 },
  { attacker: 'bug', defender: 'fighting', effectiveness: 0.5 },
  { attacker: 'bug', defender: 'flying', effectiveness: 0.5 },
  { attacker: 'bug', defender: 'psychic', effectiveness: 2.0 },
  { attacker: 'bug', defender: 'ghost', effectiveness: 0.5 },
  { attacker: 'bug', defender: 'poison', effectiveness: 2.0 },
  { attacker: 'rock', defender: 'fire', effectiveness: 2.0 },
  { attacker: 'rock', defender: 'fighting', effectiveness: 0.5 },
  { attacker: 'rock', defender: 'ground', effectiveness: 0.5 },
  { attacker: 'rock', defender: 'flying', effectiveness: 2.0 },
  { attacker: 'rock', defender: 'bug', effectiveness: 2.0 },
  { attacker: 'rock', defender: 'ice', effectiveness: 2.0 },
  { attacker: 'ghost', defender: 'normal', effectiveness: 0.0 },  // Gen1バグ
  { attacker: 'ghost', defender: 'psychic', effectiveness: 0.0 }, // Gen1バグ
  { attacker: 'fire', defender: 'dragon', effectiveness: 0.5 },
  { attacker: 'water', defender: 'dragon', effectiveness: 0.5 },
  { attacker: 'electric', defender: 'dragon', effectiveness: 0.5 },
  { attacker: 'grass', defender: 'dragon', effectiveness: 0.5 },
  { attacker: 'ice', defender: 'dragon', effectiveness: 2.0 },
  { attacker: 'dragon', defender: 'dragon', effectiveness: 2.0 },
];

describe('SPEC-BATTLE-002 (parity): pokered TypeEffects テーブル完全突合', () => {
  beforeAll(() => {
    setGeneration(1);
  });
  // AC-8: TYPE_CHART の全エントリ数が pokered の type_matchups.asm と一致すること
  test('AC-8: 非デフォルトエントリ数が pokered と一致（82件）', () => {
    // TypeChart の実装が pokered と同じ82件の非default（1.0以外）エントリを持つことを確認
    // TODO: TYPE_CHART をエクスポートして直接チェックする
    // 現時点では getEffectiveness を使った間接検証
    let matchCount = 0;
    for (const entry of POKERED_TYPE_EFFECTS) {
      const result = getEffectiveness(entry.attacker, [entry.defender]);
      if (result === entry.effectiveness) matchCount++;
    }
    expect(matchCount).toBe(82);
  });

  // AC-9: 15タイプ全ての self-matchup が pokered と一致すること
  test('AC-9: 15タイプ全ての自タイプ相性が pokered と一致', () => {
    const selfMatchups: Array<{ type: PokemonType; expected: number }> = [
      { type: 'normal', expected: 1.0 },   // テーブルになし
      { type: 'fire', expected: 0.5 },      // エントリ9
      { type: 'water', expected: 0.5 },     // エントリ8
      { type: 'electric', expected: 0.5 },  // エントリ10
      { type: 'grass', expected: 0.5 },     // エントリ12
      { type: 'ice', expected: 0.5 },       // エントリ11
      { type: 'fighting', expected: 1.0 },  // テーブルになし
      { type: 'poison', expected: 0.5 },    // エントリ44
      { type: 'ground', expected: 1.0 },    // テーブルになし
      { type: 'flying', expected: 1.0 },    // テーブルになし
      { type: 'psychic', expected: 0.5 },   // エントリ13
      { type: 'bug', expected: 1.0 },       // テーブルになし
      { type: 'rock', expected: 1.0 },      // テーブルになし
      { type: 'ghost', expected: 2.0 },     // エントリ20
      { type: 'dragon', expected: 2.0 },    // エントリ82
    ];

    for (const { type, expected } of selfMatchups) {
      expect(
        getEffectiveness(type, [type]),
        `${type}→${type} should be ${expected}`
      ).toBe(expected);
    }
  });

  // pokered テーブルの全エントリをシングルタイプで突合
  describe('全82エントリの個別突合', () => {
    for (const entry of POKERED_TYPE_EFFECTS) {
      test(`${entry.attacker}→${entry.defender} = ${entry.effectiveness}`, () => {
        expect(getEffectiveness(entry.attacker, [entry.defender])).toBe(entry.effectiveness);
      });
    }
  });
});
