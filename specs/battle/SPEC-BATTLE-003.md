# SPEC-BATTLE-003: 捕獲率計算

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-BATTLE-003 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-DATA-001 |

## 1. 概要

モンスターボール使用時のポケモン捕獲成功/失敗判定の計算式を定義する。
捕獲判定・シェイク回数算出の2フェーズで構成される。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `engine/items/item_effects.asm` |
| 関数/ラベル | `ItemUseBall` (L104–585) |

### 原文抜粋（コア判定部）

```asm
; L186: Rand1 = Random()
; L194-195: if MASTER_BALL → .captured
; L198-214: Poké Ball accepts any; Great Ball ≤ 200; Ultra/Safari Ball ≤ 150
;
; L225-236: Status modifier
;   no status: Status = 0
;   BRN/PAR/PSN: Status = 12  (Rand1 - 12; if < 0 → captured)
;   FRZ/SLP:    Status = 25  (Rand1 - 25; if < 0 → captured)
;
; L239-316: HP-based check
;   BallFactor: Great Ball = 8, others = 12
;   W = ((MaxHP × 255) / BallFactor) / max(HP / 4, 1)
;   X = min(W, 255)
;   if (Rand1 - Status) > catchRate → failed
;   if W > 255 → captured
;   Rand2 = Random(); if Rand2 > X → failed, else captured
;
; L321-412: Shake count (failed only)
;   BallFactor2: Poké=255, Great=200, Ultra/Safari=150
;   Y = (catchRate × 100) / BallFactor2
;   Z = (X × Y) / 255 + Status2
;   Status2: BRN/PAR/PSN=5, FRZ/SLP=10
;   Z < 10 → 0 shakes; < 30 → 1; < 70 → 2; ≥ 70 → 3
```

## 3. 仕様内容

### 3-1. 型定義

```typescript
type BallType = 'master' | 'ultra' | 'great' | 'poke' | 'safari';
type StatusAilment = 'none' | 'burn' | 'paralysis' | 'poison' | 'freeze' | 'sleep';
type CaptureResult = 'caught' | 'broke_free';

interface CaptureInput {
  ball: BallType;
  maxHp: number;          // 1–703 (max possible in Gen1)
  currentHp: number;      // 1–maxHp
  catchRate: number;      // 1–255（wEnemyMonActualCatchRate）
  status: StatusAilment;
  /** 乱数を固定する場合に指定（テスト用）*/
  rand1?: number;         // 0–255
  rand2?: number;         // 0–255
}

interface CaptureOutput {
  result: CaptureResult;
  shakes: 0 | 1 | 2 | 3; // caught時は 3（便宜上）
}
```

### 3-2. ボール別乱数フィルタ（Rand1 有効範囲）

| ボール | 有効範囲 | 備考 |
|--------|---------|------|
| マスターボール | N/A | 即捕獲（乱数使わず） |
| モンスターボール | [0, 255] | すべて有効 |
| スーパーボール | [0, 200] | > 200 は再ループ |
| ハイパーボール | [0, 150] | > 150 は再ループ |
| サファリボール | [0, 150] | > 150 は再ループ |

### 3-3. 捕獲判定アルゴリズム（throwBall 擬似コード）

```typescript
function throwBall(input: CaptureInput): CaptureOutput {
  const { ball, maxHp, currentHp, catchRate, status } = input;

  // Phase 1: マスターボール即捕獲
  if (ball === 'master') return { result: 'caught', shakes: 3 };

  // Phase 2: Rand1 フィルタ（擬似コードでは 1 回とする）
  let rand1 = input.rand1 ?? getValidRand1(ball);

  // Phase 3: ステータス補正
  const statusMod1 = getStatusMod1(status);
  if (rand1 <= statusMod1) return { result: 'caught', shakes: 3 };
  rand1 -= statusMod1;

  // Phase 4: HP ベース計算
  const ballFactor1 = ball === 'great' ? 8 : 12;
  const hpDiv4 = Math.max(Math.floor(currentHp / 4), 1);
  const W = Math.floor(Math.floor(maxHp * 255 / ballFactor1) / hpDiv4);
  const X = Math.min(W, 255);

  if (rand1 > catchRate) return calcShakes(ball, catchRate, X, status);
  if (W > 255) return { result: 'caught', shakes: 3 };

  const rand2 = input.rand2 ?? Math.floor(Math.random() * 256);
  if (rand2 > X) return calcShakes(ball, catchRate, X, status);
  return { result: 'caught', shakes: 3 };
}

function getStatusMod1(status: StatusAilment): number {
  if (status === 'freeze' || status === 'sleep') return 25;
  if (status !== 'none') return 12;
  return 0;
}
```

### 3-4. シェイク回数計算（calcShakes 擬似コード）

```typescript
const BALL_FACTOR2: Record<BallType, number> = {
  master: 255, poke: 255, great: 200, ultra: 150, safari: 150,
};

function calcShakes(
  ball: BallType, catchRate: number, X: number, status: StatusAilment
): CaptureOutput {
  const bf2 = BALL_FACTOR2[ball];
  const Y = Math.min(Math.floor((catchRate * 100) / bf2), 255);
  // Y > 255 チェック（理論上発生しないが pokered と同じ分岐）
  // Y > 255 の場合は 3 shakes（ただし実際の最大は 170）

  let Z = Math.floor((X * Y) / 255);
  const statusMod2 = getStatusMod2(status);
  Z += statusMod2;

  const shakes = Z < 10 ? 0 : Z < 30 ? 1 : Z < 70 ? 2 : 3;
  return { result: 'broke_free', shakes: shakes as 0 | 1 | 2 | 3 };
}

function getStatusMod2(status: StatusAilment): number {
  if (status === 'freeze' || status === 'sleep') return 10;
  if (status !== 'none') return 5;
  return 0;
}
```

## 4. 受入基準

- **AC-1**: マスターボール → 常に捕獲（result='caught', shakes=3）
- **AC-2**: catchRate=255（ラッキー）、HP 満タン、ステータスなし、モンスターボール、rand1=100, rand2=0 → 捕獲
- **AC-3**: catchRate=45（フシギダネ）、HP 満タン(45)、ステータスなし、モンスターボール、rand1=200, rand2=255 → 失敗
- **AC-4**: FRZ状態（statusMod1=25）のとき rand1 ≤ 25 で即捕獲
- **AC-5**: X=0 のとき Z=0 となり shakes=0（ボールがすり抜ける）
- **AC-6**: catchRate=200, X=200, status=none → Y=(200×100)/255=78, Z=(200×78)/255=61 → shakes=2
- **AC-7**: rand1 > catchRate の場合 shakes を返し result='broke_free'

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/capture.test.ts` | AC-1〜AC-7 の個別検証 |
| 現新 | `tests/pokered-parity/capture-parity.test.ts` | 代表的ケースを pokered と突合 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/CaptureSystem.ts` | throwBall(), calcShakes() |
| `frontend/src/game/types/Battle.ts` | CaptureInput, CaptureOutput 型 |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成（engine/items/item_effects.asm 解析済み） | Claude Code |
