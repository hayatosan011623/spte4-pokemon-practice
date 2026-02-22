/**
 * SPEC-GEN2-003: Gen2 ポケモンデータ — 単体テスト
 *
 * 実装先: frontend/src/game/data/pokemon-gen2.json
 */

import { describe, test, expect } from 'vitest';
import pokemonGen2Data from '@/game/data/pokemon-gen2.json';
import { getSpecies } from '@/game/utils/PokemonFactory';

const GEN2_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass',
  'ice', 'fighting', 'poison', 'ground', 'flying',
  'psychic', 'bug', 'rock', 'ghost', 'dragon',
  'dark', 'steel',
] as const;

describe('SPEC-GEN2-003: Gen2 ポケモンデータ', () => {
  // AC-1: チコリータ (id=152) が取得可能、types=['grass']
  test('AC-1: チコリータ(id=152) が取得可能、types=[grass]', () => {
    const chikorita = getSpecies(152);
    expect(chikorita).toBeDefined();
    expect(chikorita.id).toBe(152);
    expect(chikorita.types).toEqual(['grass']);
  });

  // AC-2: ブラッキー (id=197) の types に 'dark' を含む
  test('AC-2: ブラッキー(id=197) の types に dark を含む', () => {
    const umbreon = getSpecies(197);
    expect(umbreon.types).toContain('dark');
  });

  // AC-3: ハガネール (id=208) の types が ['steel', 'ground']
  test('AC-3: ハガネール(id=208) の types が [steel, ground]', () => {
    const steelix = getSpecies(208);
    expect(steelix.types).toEqual(['steel', 'ground']);
  });

  // AC-4: ハッサム (id=212) の specialAttack(55) ≠ specialDefense(80)
  test('AC-4: ハッサム(id=212) specialAttack(55) ≠ specialDefense(80)', () => {
    const scizor = getSpecies(212);
    expect(scizor.baseStats.specialAttack).toBe(55);
    expect(scizor.baseStats.specialDefense).toBe(80);
    expect(scizor.baseStats.specialAttack).not.toBe(scizor.baseStats.specialDefense);
  });

  // AC-5: 全Gen2ポケモンの baseStats に specialAttack, specialDefense が存在
  test('AC-5: 全Gen2ポケモンに specialAttack, specialDefense が存在', () => {
    for (const pokemon of pokemonGen2Data) {
      expect(typeof pokemon.baseStats.specialAttack).toBe('number');
      expect(typeof pokemon.baseStats.specialDefense).toBe('number');
      expect(pokemon.baseStats.specialAttack).toBeGreaterThanOrEqual(1);
      expect(pokemon.baseStats.specialDefense).toBeGreaterThanOrEqual(1);
    }
  });

  // 全Gen2ポケモンのタイプが17タイプのいずれか
  test('SCHEMA: 全Gen2ポケモンのタイプが17タイプのいずれか', () => {
    for (const pokemon of pokemonGen2Data) {
      expect(pokemon.types.length).toBeGreaterThanOrEqual(1);
      expect(pokemon.types.length).toBeLessThanOrEqual(2);
      for (const t of pokemon.types) {
        expect(GEN2_TYPES as readonly string[]).toContain(t);
      }
    }
  });

  // idが152-251の範囲
  test('SCHEMA: 全Gen2ポケモンのIDが152-251の範囲内', () => {
    for (const pokemon of pokemonGen2Data) {
      expect(pokemon.id).toBeGreaterThanOrEqual(152);
      expect(pokemon.id).toBeLessThanOrEqual(251);
    }
  });

  // 重複IDなし
  test('SCHEMA: IDに重複がない', () => {
    const ids = pokemonGen2Data.map((p: { id: number }) => p.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  // 御三家の種族値チェック
  test('DATA: チコリータ 種族値 HP=45, Atk=49, Def=65, Spd=45, SpA=49, SpD=65', () => {
    const s = getSpecies(152);
    expect(s.baseStats.hp).toBe(45);
    expect(s.baseStats.attack).toBe(49);
    expect(s.baseStats.defense).toBe(65);
    expect(s.baseStats.speed).toBe(45);
    expect(s.baseStats.specialAttack).toBe(49);
    expect(s.baseStats.specialDefense).toBe(65);
  });

  test('DATA: ヒノアラシ 種族値', () => {
    const s = getSpecies(155);
    expect(s.baseStats.hp).toBe(39);
    expect(s.baseStats.attack).toBe(52);
    expect(s.baseStats.specialAttack).toBe(60);
    expect(s.baseStats.specialDefense).toBe(50);
  });

  test('DATA: ルギア 種族値', () => {
    const s = getSpecies(249);
    expect(s.baseStats.hp).toBe(106);
    expect(s.baseStats.attack).toBe(90);
    expect(s.baseStats.defense).toBe(130);
    expect(s.baseStats.specialAttack).toBe(90);
    expect(s.baseStats.specialDefense).toBe(154);
    expect(s.types).toEqual(['psychic', 'flying']);
  });

  // getSpecies でGen2ポケモンを検索可能
  test('FACTORY: getSpecies でGen2ポケモンが検索できる', () => {
    expect(() => getSpecies(152)).not.toThrow();
    expect(() => getSpecies(197)).not.toThrow();
    expect(() => getSpecies(251)).not.toThrow();
  });

  // Gen1ポケモンも引き続き検索可能（後方互換）
  test('COMPAT: getSpecies でGen1ポケモンも引き続き検索可能', () => {
    const bulbasaur = getSpecies(1);
    expect(bulbasaur.name.toLowerCase()).toBe('bulbasaur');
    const pikachu = getSpecies(25);
    expect(pikachu.name.toLowerCase()).toBe('pikachu');
  });
});
