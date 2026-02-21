# SPEC-BATTLE-001: ダメージ計算

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-BATTLE-001 |
| ステータス | APPROVED |
| 作成日 | 2025-XX-XX |
| 最終更新 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-002（タイプ相性）, SPEC-BATTLE-005（急所判定 / Phase 2） |

## 1. 概要

ポケモンバトルにおけるダメージ計算式を定義する。攻撃側のレベル・攻撃力・技の威力と、防御側の防御力から基本ダメージを算出し、タイプ一致ボーナス（STAB）、タイプ相性補正、乱数補正を順に適用する。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `engine/battle/core.asm` |
| 関数/ラベル | `CalculateDamage`, `CalculateDamage_` |
| 行番号（目安） | `CalculateDamage` ラベル周辺 |
| 補助参照 | `GetDamageVarsForPlayerAttack`, `GetDamageVarsForEnemyAttack` |

### 原文抜粋（コメント付きアセンブリ）

```asm
; pokered/engine/battle/core.asm
; CalculateDamage:
;   Calculate the base damage dealt by an attack.
;   damage = ((2 * level / 5 + 2) * power * A / D) / 50 + 2
;
; After base damage:
;   - STAB (Same Type Attack Bonus): ×1.5 if move type matches Pokemon type
;   - Type effectiveness: ×0, ×0.5, ×1, ×2 (can stack for dual types)
;   - Random factor: ×(217..255)/255 = approximately 0.85..1.0
```

## 3. 仕様内容

### 3-1. 計算式

```typescript
interface DamageInput {
  level: number;          // 攻撃側レベル（1-100）
  power: number;          // 技の威力（0-250）
  attack: number;         // 攻撃側の こうげき or とくしゅ
  defense: number;        // 防御側の ぼうぎょ or とくしゅ
  stab: boolean;          // タイプ一致ボーナス適用か
  effectiveness: number;  // タイプ相性倍率（0, 0.25, 0.5, 1, 2, 4）
  randomFactor?: number;  // 乱数（0.85-1.0）。省略時はランダム
  isCritical?: boolean;   // 急所（Phase 2）
}

function calculateDamage(input: DamageInput): number {
  const { level, power, attack, defense, stab, effectiveness, randomFactor, isCritical } = input;

  // 威力0の技（変化技）はダメージ0
  if (power === 0) return 0;

  // タイプ相性が0（効果がない）はダメージ0
  if (effectiveness === 0) return 0;

  // 急所時はレベルを2倍にする（Phase 2で実装、Phase 1ではfalse固定）
  const effectiveLevel = isCritical ? level * 2 : level;

  // 基本ダメージ計算（全て整数演算、端数切捨て）
  // pokered: CalculateDamage L4299, engine/battle/core.asm
  let damage = Math.floor((2 * effectiveLevel) / 5) + 2;
  damage = Math.floor(damage * power * attack / defense);
  damage = Math.floor(damage / 50);
  damage = Math.min(damage, 997);  // MAX_NEUTRAL_DAMAGE - MIN_NEUTRAL_DAMAGE = 997 でキャップ
  damage = damage + 2;             // + MIN_NEUTRAL_DAMAGE (= 2)

  // STAB（タイプ一致ボーナス）: 1.5倍（端数切捨て）
  if (stab) {
    damage = Math.floor(damage * 3 / 2);
  }

  // タイプ相性補正
  damage = Math.floor(damage * effectiveness);

  // 乱数補正: 217〜255 の範囲で乗算し、255で割る（damage ≤ 1 はスキップ）
  // pokered: RandomizeDamage L5420
  if (damage > 1) {
    const rand = randomFactor ?? ((Math.floor(Math.random() * 39) + 217) / 255);
    damage = Math.floor(damage * rand);
  }

  // 最低ダメージ保証: 1以上（ただし効果がない場合を除く）
  if (damage === 0) damage = 1;

  return damage;
}
```

### 3-2. 入力

| パラメータ | 型 | 範囲 | 説明 |
|-----------|-----|------|------|
| level | number | 1 - 100 | 攻撃側ポケモンのレベル |
| power | number | 0 - 250 | 使用する技の威力。0は変化技 |
| attack | number | 1 - 999 | 攻撃側のステータス。物理技→こうげき、特殊技→とくしゅ |
| defense | number | 1 - 999 | 防御側のステータス。物理技→ぼうぎょ、特殊技→とくしゅ |
| stab | boolean | true/false | 攻撃側のタイプと技のタイプが一致するか |
| effectiveness | number | 0, 0.25, 0.5, 1, 2, 4 | タイプ相性倍率（SPEC-BATTLE-002参照）|
| randomFactor | number? | 0.85 - 1.0 | テスト用に乱数を固定する場合に使用 |
| isCritical | boolean? | true/false | 急所ヒット（Phase 2。Phase 1ではfalse固定）|

### 3-3. 出力

| 出力 | 型 | 範囲 | 説明 |
|------|-----|------|------|
| damage | number | 0以上の整数 | 計算されたダメージ値 |

### 3-4. 特殊条件・エッジケース

| # | 条件 | 挙動 |
|---|------|------|
| E-1 | power === 0（変化技） | return 0 |
| E-2 | effectiveness === 0（効果がない） | return 0 |
| E-3 | 計算結果が0以下になる場合 | damage = 1（最低保証） |
| E-4 | 全ての除算 | 端数切捨て（Math.floor）|
| E-5 | STAB乗算 | `damage * 3 / 2` を floor（`damage * 1.5` ではない） |
| E-6 | 乱数の範囲 | 217〜255 の整数値を255で割る（39段階） |

## 4. 受入基準（Acceptance Criteria）

- **AC-1**: Lv5, Power40, Atk52, Def35, STAB=false, Eff=1.0, Rand=1.0 → **damage = 6**
  - 計算過程: floor(2*5/5)+2=4 → floor(4*40*52/35)=237 → floor(237/50)+2=6 → ×Eff1.0 → ×Rand1.0 → **6**
  - ※ pokered アセンブリ再検証済み (2026-02-22, legacy/analysis/ANALYSIS-BATTLE-damage-calculation.md)
- **AC-2**: AC-1と同条件で STAB=true → **damage = floor(6 * 3 / 2) = 9**
- **AC-3**: AC-1と同条件で Eff=2.0（こうかばつぐん） → **damage = 12**
- **AC-4**: AC-1と同条件で Eff=0.0（こうかがないようだ） → **damage = 0**
- **AC-5**: Lv1, Power10, Atk5, Def200, STAB=false, Eff=0.5, Rand=0.85 → **damage = 1**（最低保証）
- **AC-6**: Power=0（変化技） → **damage = 0**（最低保証は適用しない）
- **AC-7**: Lv100, Power250, Atk999, Def1 → オーバーフローせず正の整数を返す
- **AC-8**: randomFactorを省略した場合、10000回の試行でダメージが一定の分散を持つ

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/damage-calculation.test.ts` | AC-1〜AC-7の個別検証 |
| 現新 | `tests/pokered-parity/damage-parity.test.ts` | pokered正解データとの突合（50件以上） |
| 統計 | `tests/statistical/damage-random.test.ts` | AC-8（乱数分布の検証、10万回試行） |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/BattleSystem.ts` | calculateDamage 関数 |
| `frontend/src/game/types/Battle.ts` | DamageInput, DamageOutput 型定義 |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2025-XX-XX | 初版作成 | Claude Code |
| 2026-02-22 | AC-1(11→6)/AC-2(16→9)/AC-3(22→12) を pokered 再検証で修正。計算式を Math.min+2 形式に更新。RandomizeDamage の damage≤1スキップを追記。ステータスを APPROVED に変更 | Claude Code |
