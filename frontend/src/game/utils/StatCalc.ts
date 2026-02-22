/**
 * Gen1 ステータス計算
 *
 * @see legacy/pokered/engine/pokemon/stats.asm — CalcStats
 */

/**
 * HP計算: floor((2*base + dv) * level / 100) + level + 10
 */
export function calcHP(base: number, dv: number, level: number): number {
  return Math.floor((2 * base + dv) * level / 100) + level + 10;
}

/**
 * 通常ステータス計算: floor((2*base + dv) * level / 100) + 5
 */
export function calcStat(base: number, dv: number, level: number): number {
  return Math.floor((2 * base + dv) * level / 100) + 5;
}
