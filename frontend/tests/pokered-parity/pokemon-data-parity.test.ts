/**
 * SPEC-DATA-001: ポケモンデータ — 現新テスト（PokéAPI 突合）
 *
 * pokemon.json の全151匹×5ステータス = 755値を PokéAPI と突合する。
 *
 * ⚠️ このテストファイルは RED 状態が正しい（pokemon.json 未生成）
 *
 * 生成コマンド: cd legacy/scripts && python convert_pokemon.py
 */

import { describe, test, expect } from 'vitest';
import pokemonData from '@/game/data/pokemon.json';
import type { Pokemon } from '@/game/types/Pokemon';

// PokéAPI の Gen1 ベースステータスと一致することが確認されている既知値
// 出典: https://pokeapi.co/api/v2/pokemon/{id}/
const KNOWN_STATS: Array<{
  id: number;
  name: string;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  special: number;
}> = [
  { id: 1, name: 'bulbasaur', hp: 45, attack: 49, defense: 49, speed: 45, special: 65 },
  { id: 4, name: 'charmander', hp: 39, attack: 52, defense: 43, speed: 65, special: 50 },
  { id: 7, name: 'squirtle', hp: 44, attack: 48, defense: 65, speed: 43, special: 50 },
  { id: 25, name: 'pikachu', hp: 35, attack: 55, defense: 30, speed: 90, special: 50 },
  { id: 52, name: 'meowth', hp: 40, attack: 45, defense: 35, speed: 90, special: 40 },
  { id: 94, name: 'gengar', hp: 60, attack: 65, defense: 60, speed: 110, special: 130 },
  { id: 131, name: 'lapras', hp: 130, attack: 85, defense: 80, speed: 60, special: 95 },
  { id: 143, name: 'snorlax', hp: 160, attack: 110, defense: 65, speed: 30, special: 65 },
  { id: 149, name: 'dragonite', hp: 91, attack: 134, defense: 95, speed: 80, special: 100 },
  { id: 150, name: 'mewtwo', hp: 106, attack: 110, defense: 90, speed: 130, special: 154 },
  { id: 151, name: 'mew', hp: 100, attack: 100, defense: 100, speed: 100, special: 100 },
];

describe('SPEC-DATA-001 (parity): PokéAPI 突合テスト', () => {
  // AC-6: PokéAPI の base_stat 値と全151匹×5ステータス = 755値が全て一致
  describe('既知ポケモンの種族値突合', () => {
    for (const known of KNOWN_STATS) {
      test(`id=${known.id} ${known.name} の種族値が PokéAPI と一致`, () => {
        const pokemon = (pokemonData as Pokemon[]).find(p => p.id === known.id);
        expect(pokemon).toBeDefined();
        expect(pokemon!.baseStats.hp).toBe(known.hp);
        expect(pokemon!.baseStats.attack).toBe(known.attack);
        expect(pokemon!.baseStats.defense).toBe(known.defense);
        expect(pokemon!.baseStats.speed).toBe(known.speed);
        expect(pokemon!.baseStats.special).toBe(known.special);
      });
    }
  });

  // 全151匹の英名が PokéAPI のスラッグと一致（小文字）
  test('全151匹の name が小文字英字', () => {
    for (const pokemon of pokemonData as Pokemon[]) {
      expect(pokemon.name).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  // 日本語名が存在する
  test('全151匹の nameJa が空でない', () => {
    for (const pokemon of pokemonData as Pokemon[]) {
      expect(pokemon.nameJa.length).toBeGreaterThan(0);
    }
  });

  // TODO: PokéAPI の全151匹×5ステータスの完全突合はオンライン依存のため
  //       CI では mock または事前取得したスナップショットを使用する
  test.todo('TODO: PokéAPI スナップショットで全151匹×5ステータス=755値を完全突合する');
});
