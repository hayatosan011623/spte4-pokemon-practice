/**
 * タイプ相性システム
 *
 * @spec SPEC-BATTLE-002, SPEC-GEN2-001
 * @see legacy/pokered/data/types/type_matchups.asm — TypeEffects テーブル
 * @see legacy/analysis/ANALYSIS-TYPE-effectiveness.md
 */

import type { PokemonType } from '@/game/types/Pokemon';
import typeChartGen1 from '@/game/data/type-chart.json';
import typeChartGen2 from '@/game/data/type-chart-gen2.json';

type ChartData = Record<string, Record<string, number>>;

const TYPE_CHART_GEN1 = typeChartGen1 as ChartData;
const TYPE_CHART_GEN2 = typeChartGen2 as ChartData;

/** 現在使用するタイプチャート（デフォルト Gen2） */
let activeChart: ChartData = TYPE_CHART_GEN2;

/** タイプチャートの世代を切り替える（テスト用） */
export function setGeneration(gen: 1 | 2): void {
  activeChart = gen === 1 ? TYPE_CHART_GEN1 : TYPE_CHART_GEN2;
}

/**
 * タイプ相性倍率計算
 *
 * @spec SPEC-BATTLE-002, SPEC-GEN2-001
 *
 * 計算式:
 *   - activeChart[attackType][defenseType] を乗算（デフォルト 1.0）
 *   - デュアルタイプは両タイプを順に乗算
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
  const attackChart = activeChart[attackType];

  for (const defType of defenderTypes) {
    const value = attackChart?.[defType];
    if (value !== undefined) {
      multiplier *= value;
    }
    // テーブルにないエントリはデフォルト 1.0（乗算変化なし）
  }

  return multiplier;
}
