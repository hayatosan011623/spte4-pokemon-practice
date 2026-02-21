# SPEC-BATTLE-002: タイプ相性

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-BATTLE-002 |
| ステータス | APPROVED |
| 作成日 | 2025-XX-XX |
| 最終更新 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-001（ダメージ計算で使用） |

## 1. 概要

ポケモンの技のタイプと防御側ポケモンのタイプの組み合わせで決まる相性倍率を定義する。Gen1では15タイプが存在し、15×15=225通りの組み合わせがある。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `data/types/type_matchups.asm` |
| 関数/ラベル | `TypeEffects` |
| 補助 | `engine/battle/core.asm` — `AIGetTypeEffectiveness` |

### 原文抜粋

```asm
; data/types/type_matchups.asm
TypeEffects:
;  attacker,    defender,    effectiveness
db WATER,       FIRE,        SUPER_EFFECTIVE
db FIRE,        GRASS,       SUPER_EFFECTIVE
db FIRE,        ICE,         SUPER_EFFECTIVE
db GRASS,       WATER,       SUPER_EFFECTIVE
db ELECTRIC,    WATER,       SUPER_EFFECTIVE
db NORMAL,      GHOST,       NO_EFFECT
; ... (全エントリ)
db $FF ; terminator
```

## 3. 仕様内容

### 3-1. タイプ一覧（Gen1: 15タイプ）

```typescript
const GEN1_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass',
  'ice', 'fighting', 'poison', 'ground', 'flying',
  'psychic', 'bug', 'rock', 'ghost', 'dragon'
] as const;

type PokemonType = typeof GEN1_TYPES[number];
```

### 3-2. 相性判定ロジック

```typescript
function getEffectiveness(attackType: PokemonType, defenderTypes: PokemonType[]): number {
  let multiplier = 1.0;
  for (const defType of defenderTypes) {
    const effect = TYPE_CHART[attackType][defType];
    multiplier *= effect;
  }
  return multiplier;
}
```

### 3-3. 相性倍率

| 表示テキスト | 倍率 | pokered定数 |
|-------------|------|------------|
| こうかばつぐんだ！ | 2.0 | SUPER_EFFECTIVE |
| （通常、表示なし） | 1.0 | （デフォルト） |
| こうかはいまひとつだ | 0.5 | NOT_VERY_EFFECTIVE |
| こうかがないようだ | 0.0 | NO_EFFECT |

デュアルタイプの場合は乗算: 例）水→岩/地面 = 2.0 × 2.0 = **4.0**

### 3-4. 特殊条件

| # | 条件 | 挙動 |
|---|------|------|
| E-1 | ノーマル→ゴースト | 0.0（効果がない）|
| E-2 | 格闘→ゴースト | 0.0（効果がない）|
| E-3 | ゴースト→ノーマル | 0.0（効果がない）— Gen1のバグ仕様 |
| E-4 | エスパー→ゴースト | 0.0（効果がない）— Gen1のバグ仕様（本来は2.0） |
| E-5 | デュアルタイプで片方が無効 | 0.0（他方が何であれ無効） |

**注意: E-3, E-4 は Gen1 の有名なバグ仕様であり、pokered準拠で再現する。**

## 4. 受入基準

- **AC-1**: 水→炎 = 2.0（こうかばつぐん）
- **AC-2**: 炎→水 = 0.5（いまひとつ）
- **AC-3**: ノーマル→ゴースト = 0.0（効果がない）
- **AC-4**: ゴースト→ノーマル = 0.0（Gen1バグ仕様の再現）
- **AC-5**: 水→岩/地面（デュアルタイプ）= 4.0（2.0 × 2.0）
- **AC-6**: 電気→水/飛行（デュアルタイプ）= 4.0（2.0 × 2.0）
- **AC-7**: 地面→飛行 = 0.0（デュアルタイプで片方無効）
- **AC-8**: TYPE_CHART の全エントリ数が pokered の type_matchups.asm と一致すること
- **AC-9**: 15タイプ全ての self-matchup（自分→自分）の値が pokered と一致すること

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/type-effectiveness.test.ts` | AC-1〜AC-7の個別検証 |
| 現新 | `tests/pokered-parity/type-chart-parity.test.ts` | pokered の全相性エントリとの完全突合 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/TypeChart.ts` | TYPE_CHART定数, getEffectiveness関数 |
| `frontend/src/game/data/type-chart.json` | 相性データ（pokeredから変換） |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2025-XX-XX | 初版作成 | Claude Code |
