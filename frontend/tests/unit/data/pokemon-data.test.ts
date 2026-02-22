/**
 * SPEC-DATA-001: ポケモンデータスキーマ — 単体テスト
 *
 * 実装先:
 *   frontend/src/game/types/Pokemon.ts  — 型定義
 *   frontend/src/game/data/pokemon.json — データ（convert_pokemon.py で生成）
 *
 * ⚠️ このテストファイルは RED 状態が正しい（pokemon.json 未生成）
 *
 * 生成コマンド: cd legacy/scripts && python convert_pokemon.py
 */

import { describe, test, expect } from 'vitest';
import pokemonData from '@/game/data/pokemon.json';
import type { Pokemon } from '@/game/types/Pokemon';

const GEN1_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass',
  'ice', 'fighting', 'poison', 'ground', 'flying',
  'psychic', 'bug', 'rock', 'ghost', 'dragon',
] as const;

type PokemonType = typeof GEN1_TYPES[number];

describe('SPEC-DATA-001: ポケモンデータスキーマ', () => {
  // AC-1: 151件のエントリが存在する
  test('AC-1: pokemon.json に151件のエントリが存在する', () => {
    expect(Array.isArray(pokemonData)).toBe(true);
    expect(pokemonData).toHaveLength(151);
  });

  // AC-2: id=1 フシギダネ の種族値が正しい
  test('AC-2: id=1（フシギダネ）hp=45/atk=49/def=49/spd=45/spc=65', () => {
    const bulbasaur = (pokemonData as Pokemon[]).find(p => p.id === 1);
    expect(bulbasaur).toBeDefined();
    expect(bulbasaur!.baseStats.hp).toBe(45);
    expect(bulbasaur!.baseStats.attack).toBe(49);
    expect(bulbasaur!.baseStats.defense).toBe(49);
    expect(bulbasaur!.baseStats.speed).toBe(45);
    expect(bulbasaur!.baseStats.special).toBe(65);
  });

  // AC-3: id=150 ミュウツー の種族値が正しい
  test('AC-3: id=150（ミュウツー）hp=106/atk=110/def=90/spd=130/spc=154', () => {
    const mewtwo = (pokemonData as Pokemon[]).find(p => p.id === 150);
    expect(mewtwo).toBeDefined();
    expect(mewtwo!.baseStats.hp).toBe(106);
    expect(mewtwo!.baseStats.attack).toBe(110);
    expect(mewtwo!.baseStats.defense).toBe(90);
    expect(mewtwo!.baseStats.speed).toBe(130);
    expect(mewtwo!.baseStats.special).toBe(154);
  });

  // AC-4: 全ポケモンのタイプが Gen1 の 15 タイプのいずれか
  test('AC-4: 全ポケモンのtypes が Gen1 の15タイプのいずれか', () => {
    for (const pokemon of pokemonData as Pokemon[]) {
      expect(pokemon.types.length).toBeGreaterThanOrEqual(1);
      expect(pokemon.types.length).toBeLessThanOrEqual(2);
      for (const t of pokemon.types) {
        expect(GEN1_TYPES).toContain(t as PokemonType);
      }
    }
  });

  // AC-5: 全ポケモンの baseStats が 1-255 の範囲内
  test('AC-5: 全ポケモンの baseStats が 1〜255 の範囲内', () => {
    for (const pokemon of pokemonData as Pokemon[]) {
      const stats = Object.values(pokemon.baseStats);
      for (const stat of stats) {
        expect(stat).toBeGreaterThanOrEqual(1);
        expect(stat).toBeLessThanOrEqual(255);
      }
    }
  });

  // AC-7: types の件数チェック（1 or 2タイプ）
  test('AC-7: types は1件または2件', () => {
    for (const pokemon of pokemonData as Pokemon[]) {
      expect(pokemon.types.length).toBeGreaterThanOrEqual(1);
      expect(pokemon.types.length).toBeLessThanOrEqual(2);
    }
  });

  // スキーマチェック: 必須フィールドが全て存在する
  test('SCHEMA: 全エントリに必須フィールドが存在する', () => {
    for (const pokemon of pokemonData as Pokemon[]) {
      expect(typeof pokemon.id).toBe('number');
      expect(typeof pokemon.name).toBe('string');
      expect(typeof pokemon.nameJa).toBe('string');
      expect(Array.isArray(pokemon.types)).toBe(true);
      expect(typeof pokemon.baseStats.hp).toBe('number');
      expect(typeof pokemon.baseStats.attack).toBe('number');
      expect(typeof pokemon.baseStats.defense).toBe('number');
      expect(typeof pokemon.baseStats.speed).toBe('number');
      expect(typeof pokemon.baseStats.special).toBe('number');
      expect(typeof pokemon.catchRate).toBe('number');
      expect(typeof pokemon.baseExp).toBe('number');
    }
  });

  // id が 1〜151 の連続した値
  test('SCHEMA: id が 1〜151 で重複なし', () => {
    const ids = (pokemonData as Pokemon[]).map(p => p.id).sort((a, b) => a - b);
    expect(ids[0]).toBe(1);
    expect(ids[150]).toBe(151);
    const unique = new Set(ids);
    expect(unique.size).toBe(151);
  });

  // フシギダネのタイプ順（草/毒）
  test('AC-7: id=1 のタイプ順が pokered 準拠 [grass, poison]', () => {
    const bulbasaur = (pokemonData as Pokemon[]).find(p => p.id === 1);
    expect(bulbasaur!.types[0]).toBe('grass');
    expect(bulbasaur!.types[1]).toBe('poison');
  });
});
