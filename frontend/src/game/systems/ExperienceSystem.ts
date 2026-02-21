/**
 * 経験値・レベルアップシステム
 *
 * @spec SPEC-BATTLE-004
 * @see legacy/pokered/engine/battle/experience.asm — GainExperience
 * @see legacy/pokered/engine/pokemon/experience.asm — CalcExperience, CalcLevelFromExperience
 * @see legacy/pokered/data/growth_rates.asm — GrowthRateTable
 */

export type GrowthRate =
  | 'medium_fast'   // ID 0: n³
  | 'slightly_fast' // ID 1: 3n³/4 + 10n² - 30
  | 'slightly_slow' // ID 2: 3n³/4 + 20n² - 70
  | 'medium_slow'   // ID 3: 6n³/5 - 15n² + 100n - 140
  | 'fast'          // ID 4: 4n³/5
  | 'slow';         // ID 5: 5n³/4

export interface ExpInput {
  /** 倒した敵ポケモンの基礎経験値 (1-255) */
  baseExp: number;
  /** 倒した敵ポケモンのレベル (1-100) */
  enemyLevel: number;
  isTrainerBattle: boolean;
  /** 自分のOT IDと異なる場合 true */
  isTradedMon: boolean;
}

/**
 * BoostExp (pokered BoostExp L328-340): 経験値 × 1.5
 * アセンブリ実装: q = q + (q >> 1)（切捨て）
 */
function boostExp(q: number): number {
  return q + Math.floor(q / 2);
}

/**
 * 経験値獲得計算（pokered GainExperience L57-88）
 *
 * @spec SPEC-BATTLE-004
 *
 * 計算式:
 *   1. exp = floor(baseExp * level / 7)
 *   2. 交換ポケモン: exp = floor(exp + floor(exp/2))（× 1.5）
 *   3. トレーナーバトル: exp = floor(exp + floor(exp/2))（× 1.5）
 */
export function gainExperience(input: ExpInput): number {
  const { baseExp, enemyLevel, isTrainerBattle, isTradedMon } = input;

  let exp = Math.floor((baseExp * enemyLevel) / 7);

  if (isTradedMon) {
    exp = boostExp(exp);
  }

  if (isTrainerBattle) {
    exp = boostExp(exp);
  }

  return exp;
}

/**
 * 成長速度グループ別・レベルに必要な経験値（pokered CalcExperience）
 *
 * @spec SPEC-BATTLE-004
 *
 * 6種の多項式（data/growth_rates.asm GrowthRateTable）:
 *   medium_fast:   n³
 *   slightly_fast: 3n³/4 + 10n² - 30
 *   slightly_slow: 3n³/4 + 20n² - 70
 *   medium_slow:   6n³/5 - 15n² + 100n - 140
 *   fast:          4n³/5
 *   slow:          5n³/4
 */
export function expForLevel(level: number, growthRate: GrowthRate): number {
  const n = level;
  const n2 = n * n;
  const n3 = n2 * n;

  switch (growthRate) {
    case 'medium_fast':
      return Math.floor(n3);

    case 'slightly_fast':
      return Math.floor((3 * n3) / 4 + 10 * n2 - 30);

    case 'slightly_slow':
      return Math.floor((3 * n3) / 4 + 20 * n2 - 70);

    case 'medium_slow':
      return Math.floor((6 * n3) / 5 - 15 * n2 + 100 * n - 140);

    case 'fast':
      return Math.floor((4 * n3) / 5);

    case 'slow':
      return Math.floor((5 * n3) / 4);
  }
}

/**
 * 現在経験値からレベルを計算（pokered CalcLevelFromExperience L2-28）
 *
 * @spec SPEC-BATTLE-004
 *
 * アルゴリズム: レベル1から線形サーチ
 *   level++ → expForLevel(level+1) を計算 → currentExp < expNeeded なら現在レベルで確定
 */
export function levelFromExp(currentExp: number, growthRate: GrowthRate): number {
  let level = 1;
  while (level < 100) {
    const expForNext = expForLevel(level + 1, growthRate);
    if (currentExp < expForNext) break;
    level++;
  }
  return level;
}
