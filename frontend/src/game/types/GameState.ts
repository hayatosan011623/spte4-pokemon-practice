/**
 * ゲーム状態型定義
 * @spec SPEC-BATTLE-001, SPEC-BATTLE-004, SPEC-DATA-001
 */

import type { PokemonType } from './Pokemon';
import type { GrowthRate } from '@/game/systems/ExperienceSystem';

export interface BattleMove {
  id: number;
  name: string;
  nameJa: string;
  power: number;
  type: PokemonType;
  accuracy: number;
  pp: number;
  currentPp: number;
}

export interface BattleMon {
  speciesId: number;
  name: string;
  nameJa: string;
  level: number;
  types: PokemonType[];
  maxHp: number;
  currentHp: number;
  attack: number;
  defense: number;
  speed: number;
  special: number;
  specialAttack: number;
  specialDefense: number;
  moves: BattleMove[];
  growthRate: GrowthRate;
  currentExp: number;
  baseExp: number;
  catchRate: number;
}

export interface GameState {
  party: BattleMon[];
  mapId: number;
  playerX: number;
  playerY: number;
  brockDefeated: boolean;
}
