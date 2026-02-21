/**
 * バトルシステム — ダメージ計算
 *
 * @spec SPEC-BATTLE-001
 * @see legacy/pokered/engine/battle/core.asm — CalculateDamage (L4299)
 * @see legacy/pokered/engine/battle/core.asm — AdjustDamageForMoveType (L5075)
 * @see legacy/pokered/engine/battle/core.asm — RandomizeDamage (L5420)
 * @see legacy/analysis/ANALYSIS-BATTLE-damage-calculation.md
 */

import type { DamageInput } from '@/game/types/Battle';

/** Gen1 ダメージ上限 (pokered: MAX_NEUTRAL_DAMAGE) */
const MAX_NEUTRAL_DAMAGE = 999;

/** Gen1 ダメージ加算定数 (pokered: MIN_NEUTRAL_DAMAGE) */
const MIN_NEUTRAL_DAMAGE = 2;

/** 乱数下限値 (pokered: `85 percent` = floor(0.85 × 256) = 217) */
const RANDOM_FACTOR_MIN = 217;

/** 乱数上限値 */
const RANDOM_FACTOR_MAX = 255;

/**
 * Gen1 準拠ダメージ計算
 *
 * @spec SPEC-BATTLE-001
 *
 * 計算式 (pokered CalculateDamage L4299 準拠):
 *   1. base = floor(2 * level / 5) + 2
 *   2. base = floor(base * power * attack / defense)
 *   3. base = floor(base / 50)
 *   4. base = min(base, 997)     ← pokered キャップ
 *   5. base = base + 2           ← + MIN_NEUTRAL_DAMAGE
 *   6. STAB: base = floor(base * 3 / 2)
 *   7. Eff : base = floor(base * effectiveness)
 *   8. Rand: base = floor(base * rand / 255)  ← damage > 1 のみ
 *   9. min(base, 1) if base == 0 (最低保証)
 *
 * @param input - ダメージ計算に必要な入力値
 * @returns 計算されたダメージ値（0以上の整数）
 */
export function calculateDamage(input: DamageInput): number {
  const { level, power, attack, defense, stab, effectiveness, randomFactor, isCritical } = input;

  // 変化技（威力0）はダメージ0（最低保証も適用しない）
  if (power === 0) return 0;

  // タイプ無効はダメージ0（最低保証も適用しない）
  if (effectiveness === 0) return 0;

  // 急所ヒット時はレベルを2倍（GetDamageVarsForPlayerAttack L4136: sla e）
  const effectiveLevel = isCritical ? level * 2 : level;

  // ① 基本ダメージ計算（pokered CalculateDamage L4344-L4385 準拠）
  // すべて整数演算（端数切捨て）
  let damage = Math.floor((2 * effectiveLevel) / 5) + 2;
  damage = Math.floor(damage * power * attack / defense);
  damage = Math.floor(damage / 50);

  // ② 上限キャップ（pokered: MAX_NEUTRAL_DAMAGE - MIN_NEUTRAL_DAMAGE = 997）
  damage = Math.min(damage, MAX_NEUTRAL_DAMAGE - MIN_NEUTRAL_DAMAGE);

  // ③ + MIN_NEUTRAL_DAMAGE（pokered L4456: add MIN_NEUTRAL_DAMAGE）
  damage = damage + MIN_NEUTRAL_DAMAGE;

  // ④ STAB（タイプ一致ボーナス）: × 1.5 (pokered AdjustDamageForMoveType L5108-L5125)
  // srl b; rr c; add hl,bc → floor(damage + floor(damage/2)) = floor(damage * 3/2)
  if (stab) {
    damage = Math.floor(damage * 3 / 2);
  }

  // ⑤ タイプ相性補正（pokered AdjustDamageForMoveType L5150-L5165）
  // tableValue / 10: SUPER_EFFECTIVE=20/10=2.0, NOT_VERY=5/10=0.5, NO_EFFECT=0/10=0.0
  damage = Math.floor(damage * effectiveness);

  // ⑥ 乱数補正（pokered RandomizeDamage L5420-L5454）
  // damage ≤ 1 はスキップ（pokered L5423-L5427: ret c if damage <= 1）
  if (damage > 1) {
    const multiplier = randomFactor !== undefined
      ? Math.round(randomFactor * RANDOM_FACTOR_MAX)
      : Math.floor(Math.random() * (RANDOM_FACTOR_MAX - RANDOM_FACTOR_MIN + 1)) + RANDOM_FACTOR_MIN;
    damage = Math.floor(damage * multiplier / RANDOM_FACTOR_MAX);
  }

  // ⑦ 最低ダメージ保証: 1 以上（effectiveness=0 の場合を除く、上で return 済み）
  if (damage === 0) damage = 1;

  return damage;
}
