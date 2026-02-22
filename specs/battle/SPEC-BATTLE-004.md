# SPEC-BATTLE-004: 経験値・レベルアップ

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-BATTLE-004 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-DATA-001 |

## 1. 概要

バトル勝利時に獲得する経験値の計算式と、レベルアップの判定ロジックを定義する。
6種類の成長速度グループ（GrowthRate）の経験値テーブル式も含む。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `engine/battle/experience.asm` |
| 関数/ラベル | `GainExperience` (L1–92), `BoostExp` (L328–340) |
| 補助 | `engine/pokemon/experience.asm` — `CalcExperience` (L31–137), `CalcLevelFromExperience` (L2–28) |
| 補助 | `data/growth_rates.asm` — `GrowthRateTable` |

### 原文抜粋

```asm
; GainExperience (experience.asm L57-88):
;   base_exp * level → Multiply → / 7 → Divide
;   if traded mon (OTID ≠ PlayerID) → BoostExp (× 1.5)
;   if trainer battle (wIsInBattle == 2) → BoostExp (× 1.5)

; BoostExp (L328-340):
;   hQuotient = hQuotient + (hQuotient >> 1)  ← × 1.5 の整数演算

; GrowthRateTable (data/growth_rates.asm):
;   growth_rate 1, 1,   0,   0,   0  ; Medium Fast   (n³)
;   growth_rate 3, 4,  10,   0,  30  ; Slightly Fast (3n³/4 + 10n² - 30)
;   growth_rate 3, 4,  20,   0,  70  ; Slightly Slow (3n³/4 + 20n² - 70)
;   growth_rate 6, 5, -15, 100, 140  ; Medium Slow   (6n³/5 - 15n² + 100n - 140)
;   growth_rate 4, 5,   0,   0,   0  ; Fast          (4n³/5)
;   growth_rate 5, 4,   0,   0,   0  ; Slow          (5n³/4)
```

## 3. 仕様内容

### 3-1. 型定義

```typescript
type GrowthRate =
  | 'medium_fast'    // 0: 1n³
  | 'slightly_fast'  // 1: 3n³/4 + 10n² - 30
  | 'slightly_slow'  // 2: 3n³/4 + 20n² - 70
  | 'medium_slow'    // 3: 6n³/5 - 15n² + 100n - 140
  | 'fast'           // 4: 4n³/5
  | 'slow';          // 5: 5n³/4

interface ExpInput {
  baseExp: number;       // 倒した敵ポケモンの基礎経験値 (1-255)
  enemyLevel: number;    // 倒した敵ポケモンのレベル (1-100)
  isTrainerBattle: boolean;
  isTradedMon: boolean;  // 自分のOT IDと異なる場合 true
}

interface LevelInfo {
  growthRate: GrowthRate;
  currentExp: number;    // 現在の累積経験値
}
```

### 3-2. 経験値獲得計算（gainExperience）

```typescript
function gainExperience(input: ExpInput): number {
  const { baseExp, enemyLevel, isTrainerBattle, isTradedMon } = input;

  // Step 1: base_exp * level / 7（切捨て）
  let exp = Math.floor((baseExp * enemyLevel) / 7);

  // Step 2: 交換ポケモンボーナス × 1.5（切捨て）
  if (isTradedMon) {
    exp = Math.floor(exp + Math.floor(exp / 2));  // BoostExp: q + q>>1
  }

  // Step 3: トレーナーバトルボーナス × 1.5（切捨て）
  if (isTrainerBattle) {
    exp = Math.floor(exp + Math.floor(exp / 2));  // BoostExp: q + q>>1
  }

  return exp;
}
```

**注意**: 両ボーナスが同時適用される場合は `base × 1.5 × 1.5 = base × 2.25`（切捨てにより完全乗算とは異なる可能性あり）。

### 3-3. 成長速度グループ別・レベル必要経験値（expForLevel）

```typescript
function expForLevel(level: number, growthRate: GrowthRate): number {
  const n = level;
  switch (growthRate) {
    case 'medium_fast':   // ID 0: n³
      return Math.floor(n ** 3);
    case 'slightly_fast': // ID 1: 3n³/4 + 10n² - 30
      return Math.floor((3 * n ** 3) / 4 + 10 * n ** 2 - 30);
    case 'slightly_slow': // ID 2: 3n³/4 + 20n² - 70
      return Math.floor((3 * n ** 3) / 4 + 20 * n ** 2 - 70);
    case 'medium_slow':   // ID 3: 6n³/5 - 15n² + 100n - 140
      return Math.floor((6 * n ** 3) / 5 - 15 * n ** 2 + 100 * n - 140);
    case 'fast':          // ID 4: 4n³/5
      return Math.floor((4 * n ** 3) / 5);
    case 'slow':          // ID 5: 5n³/4
      return Math.floor((5 * n ** 3) / 4);
  }
}
```

### 3-4. 現在経験値からレベル計算（levelFromExp）

```typescript
function levelFromExp(currentExp: number, growthRate: GrowthRate): number {
  // pokered CalcLevelFromExperience: レベル1から線形サーチ
  let level = 1;
  while (level < 100) {
    const expForNext = expForLevel(level + 1, growthRate);
    if (currentExp < expForNext) break;
    level++;
  }
  return level;
}
```

### 3-5. 経験値上限（レベル100キャップ）

経験値は各成長速度の「レベル100必要経験値」を超えて加算されない（pokered L108–134）。

## 4. 受入基準

- **AC-1**: フシギダネ（baseExp=64）LV10の野生、自分のポケモン → `floor(64×10/7)` = `floor(91.4)` = **91**
- **AC-2**: AC-1 と同条件でトレーナーバトル → `floor(91 + floor(91/2))` = `floor(91+45)` = **136**
- **AC-3**: AC-2 と同条件で交換ポケモン → `floor(136 + floor(136/2))` = **204**
- **AC-4**: Medium Slow (6n³/5 - 15n² + 100n - 140) lv5 → `floor(6×125/5 - 15×25 + 100×5 - 140)` = `floor(150-375+500-140)` = **135**
- **AC-5**: Medium Fast lv1 → expForLevel(1) = **1** ；lv100 → **1,000,000**
- **AC-6**: Fast lv100 → `floor(4×1,000,000/5)` = **800,000**
- **AC-7**: Slow lv100 → `floor(5×1,000,000/4)` = **1,250,000**
- **AC-8**: levelFromExp(1000000, 'medium_fast') = **100**

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/experience.test.ts` | AC-1〜AC-8 の個別検証 |
| 現新 | `tests/pokered-parity/exp-parity.test.ts` | 各成長速度 LV1〜100 の全値突合 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/ExperienceSystem.ts` | gainExperience(), expForLevel(), levelFromExp() |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成（engine/battle/experience.asm, data/growth_rates.asm 解析済み） | Claude Code |
