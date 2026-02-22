/**
 * BattleMon 生成ユーティリティ
 */

import pokemonDataJson from '@/game/data/pokemon.json';
import { calcHP, calcStat } from '@/game/utils/StatCalc';
import { expForLevel } from '@/game/systems/ExperienceSystem';
import type { BattleMon, BattleMove } from '@/game/types/GameState';
import type { PokemonType } from '@/game/types/Pokemon';
import type { GrowthRate } from '@/game/systems/ExperienceSystem';

import pokemonGen2Json from '@/game/data/pokemon-gen2.json';

type PokemonJson = {
  id: number;
  name: string;
  nameJa?: string;
  types: string[];
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    speed: number;
    special: number;
    specialAttack?: number;
    specialDefense?: number;
  };
  catchRate: number;
  baseExp: number;
};

const pokemonList = pokemonDataJson as PokemonJson[];
const pokemonGen2List = pokemonGen2Json as PokemonJson[];
const allPokemon = [...pokemonList, ...pokemonGen2List];

export function getSpecies(speciesId: number): PokemonJson {
  const s = allPokemon.find(p => p.id === speciesId);
  if (!s) throw new Error(`Unknown speciesId: ${speciesId}`);
  return s;
}

export function makeBattleMon(
  speciesId: number,
  level: number,
  moves: BattleMove[],
  growthRate: GrowthRate,
  dv = 8,
): BattleMon {
  const s = getSpecies(speciesId);
  const bs = s.baseStats;
  const maxHp = calcHP(bs.hp, dv, level);
  const spAtkBase = bs.specialAttack ?? bs.special;
  const spDefBase = bs.specialDefense ?? bs.special;
  const specialVal = calcStat(bs.special, dv, level);
  return {
    speciesId,
    name: s.name,
    nameJa: s.nameJa ?? s.name,
    level,
    types: s.types as PokemonType[],
    maxHp,
    currentHp: maxHp,
    attack: calcStat(bs.attack, dv, level),
    defense: calcStat(bs.defense, dv, level),
    speed: calcStat(bs.speed, dv, level),
    special: specialVal,
    specialAttack: calcStat(spAtkBase, dv, level),
    specialDefense: calcStat(spDefBase, dv, level),
    moves,
    growthRate,
    currentExp: expForLevel(level, growthRate),
    baseExp: s.baseExp,
    catchRate: s.catchRate,
  };
}

/** 野生ポケモン生成（Tackle 1 種のみ） */
export function makeWildMon(speciesId: number, level: number): BattleMon {
  const tackle: BattleMove = {
    id: 33,
    name: 'Tackle',
    nameJa: 'たいあたり',
    power: 35,
    type: 'normal',
    accuracy: 100,
    pp: 35,
    currentPp: 35,
  };
  return makeBattleMon(speciesId, level, [tackle], 'medium_fast', 8);
}

/** ニビジムのタケシのチーム */
export function makeBrockTeam(): BattleMon[] {
  const tackle: BattleMove = {
    id: 33, name: 'Tackle', nameJa: 'たいあたり',
    power: 35, type: 'normal', accuracy: 100, pp: 35, currentPp: 35,
  };
  const defCurl: BattleMove = {
    id: 111, name: 'Defense Curl', nameJa: 'まるくなる',
    power: 0, type: 'normal', accuracy: 100, pp: 40, currentPp: 40,
  };
  const bide: BattleMove = {
    id: 117, name: 'Bide', nameJa: 'がまん',
    power: 0, type: 'normal', accuracy: 100, pp: 10, currentPp: 10,
  };

  // Geodude speciesId=74, lv12
  const geodude = makeBattleMon(74, 12, [tackle, defCurl], 'medium_slow', 8);
  // Onix speciesId=95, lv14
  const onix = makeBattleMon(95, 14, [tackle, bide], 'medium_slow', 8);

  return [geodude, onix];
}
