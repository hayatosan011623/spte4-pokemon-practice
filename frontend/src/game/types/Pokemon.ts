/**
 * ポケモン型定義 (Gen1)
 * @spec SPEC-DATA-001
 */

export const GEN1_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass',
  'ice', 'fighting', 'poison', 'ground', 'flying',
  'psychic', 'bug', 'rock', 'ghost', 'dragon',
] as const;

export type PokemonType = typeof GEN1_TYPES[number];

export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  special: number;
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
