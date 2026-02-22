/**
 * バトル関連型定義
 * @spec SPEC-BATTLE-001
 */

export interface DamageInput {
  /** 攻撃側ポケモンのレベル (1-100) */
  level: number;
  /** 使用する技の威力 (0-250)。0 は変化技 */
  power: number;
  /** 攻撃側のステータス。物理技→こうげき、特殊技→とくしゅ (1-999) */
  attack: number;
  /** 防御側のステータス。物理技→ぼうぎょ、特殊技→とくしゅ (1-999) */
  defense: number;
  /** タイプ一致ボーナス (STAB) を適用するか */
  stab: boolean;
  /** タイプ相性倍率 (0, 0.5, 1, 2, 4) */
  effectiveness: number;
  /** 乱数因子 (217/255 〜 1.0)。省略時はランダム */
  randomFactor?: number;
  /** 急所ヒット (Phase 2。Phase 1 では false 固定) */
  isCritical?: boolean;
}
