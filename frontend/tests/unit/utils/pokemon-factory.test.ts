/**
 * PokemonFactory — BattleMon生成ユーティリティ 単体テスト
 *
 * 実装先: frontend/src/game/utils/PokemonFactory.ts
 */

import { describe, test, expect } from 'vitest';
import { makeWildMon, makeBrockTeam, getSpecies, makeBattleMon } from '@/game/utils/PokemonFactory';

describe('PokemonFactory: getSpecies', () => {
  test('ゼニガメ (id=7) を取得', () => {
    const s = getSpecies(7);
    expect(s.name.toLowerCase()).toBe('squirtle');
    expect(s.baseStats.hp).toBe(44);
  });

  test('存在しないIDはエラー', () => {
    expect(() => getSpecies(9999)).toThrow();
  });
});

describe('PokemonFactory: makeWildMon', () => {
  test('ポッポ (speciesId=16) lv3 野生', () => {
    const mon = makeWildMon(16, 3);
    expect(mon.speciesId).toBe(16);
    expect(mon.level).toBe(3);
    expect(mon.moves.length).toBeGreaterThan(0);
    expect(mon.moves[0].name).toBe('Tackle');
    expect(mon.maxHp).toBeGreaterThan(0);
    expect(mon.currentHp).toBe(mon.maxHp);
  });

  test('コラッタ (speciesId=19) lv5 野生', () => {
    const mon = makeWildMon(19, 5);
    expect(mon.speciesId).toBe(19);
    expect(mon.level).toBe(5);
    expect(mon.attack).toBeGreaterThan(0);
  });
});

describe('PokemonFactory: makeBrockTeam', () => {
  test('ブロックチームは2体', () => {
    const team = makeBrockTeam();
    expect(team.length).toBe(2);
  });

  test('イシツブテ (speciesId=74) lv12', () => {
    const team = makeBrockTeam();
    const geodude = team[0];
    expect(geodude.speciesId).toBe(74);
    expect(geodude.level).toBe(12);
    expect(geodude.types).toContain('rock');
    expect(geodude.moves.length).toBeGreaterThan(0);
    expect(geodude.maxHp).toBeGreaterThan(0);
  });

  test('イワーク (speciesId=95) lv14 高い防御力', () => {
    const team = makeBrockTeam();
    const onix = team[1];
    expect(onix.speciesId).toBe(95);
    expect(onix.level).toBe(14);
    // イワークはbofdef=160 → 高防御
    expect(onix.defense).toBeGreaterThan(40);
  });
});

describe('PokemonFactory: makeBattleMon', () => {
  test('DV=15 max stats', () => {
    const tackle = { id: 33, name: 'Tackle', nameJa: 'たいあたり', power: 35, type: 'normal' as const, accuracy: 100, pp: 35, currentPp: 35 };
    const mon = makeBattleMon(7, 10, [tackle], 'medium_slow', 15);
    expect(mon.level).toBe(10);
    // DV=15のHPは DV=9より高い
    const monDv9 = makeBattleMon(7, 10, [tackle], 'medium_slow', 9);
    expect(mon.maxHp).toBeGreaterThan(monDv9.maxHp);
  });
});
