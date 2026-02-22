/**
 * 捕獲率計算システム
 *
 * @spec SPEC-BATTLE-003
 * @see legacy/pokered/engine/items/item_effects.asm — ItemUseBall (L104-585)
 */

export type BallType = 'master' | 'ultra' | 'great' | 'poke' | 'safari';
export type StatusAilment = 'none' | 'burn' | 'paralysis' | 'poison' | 'freeze' | 'sleep';

export interface CaptureInput {
  ball: BallType;
  maxHp: number;
  currentHp: number;
  catchRate: number;
  status: StatusAilment;
  /** テスト用乱数固定（省略時はランダム） */
  rand1?: number;
  rand2?: number;
}

export interface CaptureOutput {
  result: 'caught' | 'broke_free';
  shakes: 0 | 1 | 2 | 3;
}

/** ボール別 BallFactor1（HP計算用） */
const BALL_FACTOR1: Record<BallType, number> = {
  master: 12, poke: 12, great: 8, ultra: 12, safari: 12,
};

/** ボール別 BallFactor2（シェイク計算用）*/
const BALL_FACTOR2: Record<BallType, number> = {
  master: 255, poke: 255, great: 200, ultra: 150, safari: 150,
};

/**
 * ステータス補正1: rand1 から引く値（pokered L228-236）
 * FRZ/SLP=25, BRN/PAR/PSN=12, none=0
 */
function getStatusMod1(status: StatusAilment): number {
  if (status === 'freeze' || status === 'sleep') return 25;
  if (status !== 'none') return 12;
  return 0;
}

/**
 * ステータス補正2: Z に加算する値（pokered L380-392）
 * FRZ/SLP=10, BRN/PAR/PSN=5, none=0
 */
function getStatusMod2(status: StatusAilment): number {
  if (status === 'freeze' || status === 'sleep') return 10;
  if (status !== 'none') return 5;
  return 0;
}

/**
 * シェイク回数計算（pokered L321-412）
 *
 * @param ball - ボール種別
 * @param catchRate - 捕獲率（1-255）
 * @param X - HP計算結果 min(W, 255)
 * @param status - 状態異常
 */
export function calcShakes(
  ball: BallType,
  catchRate: number,
  X: number,
  status: StatusAilment,
): CaptureOutput {
  const bf2 = BALL_FACTOR2[ball];

  // Y = (catchRate × 100) / BallFactor2（切捨て）
  const Y = Math.min(Math.floor((catchRate * 100) / bf2), 255);

  // Z = (X × Y) / 255 + Status2（切捨て）
  const Z = Math.floor((X * Y) / 255) + getStatusMod2(status);

  // シェイク回数判定
  const shakes: 0 | 1 | 2 | 3 = Z < 10 ? 0 : Z < 30 ? 1 : Z < 70 ? 2 : 3;
  return { result: 'broke_free', shakes };
}

/**
 * Gen1 準拠捕獲判定（pokered ItemUseBall L177-316）
 *
 * @spec SPEC-BATTLE-003
 *
 * 処理フロー:
 *   1. マスターボール → 即捕獲
 *   2. rand1 フィルタ（ボール種別により有効範囲が異なる）
 *   3. ステータス補正（rand1 - statusMod1 < 0 → 即捕獲）
 *   4. HP ベース X 計算: W = ((maxHP×255)/BallFactor1) / max(HP/4, 1), X=min(W,255)
 *   5. rand1 > catchRate → 失敗
 *   6. W > 255 → 捕獲
 *   7. rand2 > X → 失敗、それ以外 → 捕獲
 */
export function throwBall(input: CaptureInput): CaptureOutput {
  const { ball, maxHp, currentHp, catchRate, status } = input;

  // Phase 1: マスターボール即捕獲
  if (ball === 'master') {
    return { result: 'caught', shakes: 3 };
  }

  // Phase 2: rand1 取得（テスト固定値 or ランダム）
  // 本来は有効範囲になるまでループするが、テスト用固定値は有効と見なす
  const rand1 = input.rand1 ?? Math.floor(Math.random() * 256);

  // Phase 3: ステータス補正
  const statusMod1 = getStatusMod1(status);
  if (statusMod1 > 0 && rand1 <= statusMod1) {
    return { result: 'caught', shakes: 3 };
  }
  const adjustedRand1 = rand1 - statusMod1;

  // Phase 4: HP ベース計算
  const bf1 = BALL_FACTOR1[ball];
  const hpDiv4 = Math.max(Math.floor(currentHp / 4), 1);
  const W = Math.floor(Math.floor((maxHp * 255) / bf1) / hpDiv4);
  const X = Math.min(W, 255);

  // Phase 5: catchRate チェック
  if (adjustedRand1 > catchRate) {
    return calcShakes(ball, catchRate, X, status);
  }

  // Phase 6: W > 255 → 即捕獲
  if (W > 255) {
    return { result: 'caught', shakes: 3 };
  }

  // Phase 7: rand2 チェック
  const rand2 = input.rand2 ?? Math.floor(Math.random() * 256);
  if (rand2 > X) {
    return calcShakes(ball, catchRate, X, status);
  }

  return { result: 'caught', shakes: 3 };
}
