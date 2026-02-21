/**
 * タイプ相性システム
 *
 * @spec SPEC-BATTLE-002
 * @see legacy/pokered/data/types/type_matchups.asm — TypeEffects テーブル
 * @see legacy/analysis/ANALYSIS-TYPE-effectiveness.md
 */

import type { PokemonType } from '@/game/types/Pokemon';
import typeChartData from '@/game/data/type-chart.json';

/**
 * type-chart.json は { attackType: { defenseType: multiplier } } の形式
 */
const TYPE_CHART = typeChartData as Record<string, Record<string, number>>;

/**
 * Gen1 準拠タイプ相性倍率計算
 *
 * @spec SPEC-BATTLE-002
 *
 * 計算式 (pokered AdjustDamageForMoveType L5075 準拠):
 *   - TYPE_CHART[attackType][defenseType] を乗算（デフォルト 1.0）
 *   - デュアルタイプは両タイプを順に乗算
 *   - Gen1 バグ: ゴースト→ノーマル = 0.0, ゴースト→エスパー = 0.0
 *
 * @param attackType - 技のタイプ
 * @param defenderTypes - 防御側ポケモンのタイプ（1〜2個）
 * @returns 相性倍率 (0.0, 0.25, 0.5, 1.0, 2.0, 4.0)
 */
export function getEffectiveness(
  attackType: PokemonType,
  defenderTypes: PokemonType[],
): number {
  let multiplier = 1.0;
  const attackChart = TYPE_CHART[attackType];

  for (const defType of defenderTypes) {
    const value = attackChart?.[defType];
    if (value !== undefined) {
      multiplier *= value;
    }
    // テーブルにないエントリはデフォルト 1.0（乗算変化なし）
  }

  return multiplier;
}
