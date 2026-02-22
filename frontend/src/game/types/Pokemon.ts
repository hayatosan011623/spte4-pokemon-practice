/**
 * ポケモン型定義 (Gen1 + Gen2)
 * @spec SPEC-DATA-001, SPEC-GEN2-001, SPEC-GEN2-002
 */

export const GEN1_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass',
  'ice', 'fighting', 'poison', 'ground', 'flying',
  'psychic', 'bug', 'rock', 'ghost', 'dragon',
] as const;

export const GEN2_TYPES = [
  ...GEN1_TYPES,
  'dark',
  'steel',
] as const;

export type PokemonType = typeof GEN2_TYPES[number];

export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  special: number;
  specialAttack?: number;
  specialDefense?: number;
}

export interface Pokemon {
  id: number;
  name: string;
  nameJa: string;
  types: [PokemonType] | [PokemonType, PokemonType];
  baseStats: BaseStats;
  catchRate: number;
  baseExp: number;
}
