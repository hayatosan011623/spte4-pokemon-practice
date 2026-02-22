# SPEC-DATA-002: 技データスキーマ

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-DATA-002 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-001, SPEC-BATTLE-002 |

## 1. 概要

pokered の `data/moves/moves.asm` から抽出する165技のデータスキーマを定義する。
変換スクリプトの入力仕様と、JSON出力のスキーマの両方を規定する。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `data/moves/moves.asm` |
| 補助 | `constants/move_constants.asm`, `data/moves/names.asm` |
| 補助 | `constants/move_effect_constants.asm` (エフェクトID) |

### 原文抜粋（バイナリ構造）

```asm
; MACRO move  \1=animation_id \2=effect \3=power \4=type \5=accuracy \6=pp
; MOVE_LENGTH EQU 6  ← 1エントリ = 6バイト

POUND:
  move POUND, NO_ADDITIONAL_EFFECT, 40, NORMAL, 100, 35
; → バイナリ: 01 00 28 00 64 23

FIRE_PUNCH:
  move FIRE_PUNCH, BURN_SIDE_EFFECT1, 75, FIRE, 100, 15
; → バイナリ: 07 04 4B 14 64 0F

assert_table_length NUM_ATTACKS  ; = 165
```

## 3. 仕様内容

### 3-1. バイナリレイアウト（1エントリ = 6バイト）

| オフセット | サイズ | フィールド | 説明 |
|-----------|--------|---------|-----|
| 0x00 | 1 | animationId | アニメーションID（移動IDと同値） |
| 0x01 | 1 | effect | 技エフェクトID（move_effect_constants.asm） |
| 0x02 | 1 | power | 基本威力 (0–255)。0 = 変化技 |
| 0x03 | 1 | type | タイプ定数 (type_constants.asm) |
| 0x04 | 1 | accuracy | 命中率 (0–100。100=必中技は100超の場合あり) |
| 0x05 | 1 | pp | PP最大値 (1–40、pokered で assert ≤ 40) |

### 3-2. TypeScript 型定義

```typescript
interface Move {
  id: number;            // 技ID (1–165)。0 は NO_MOVE（プレースホルダ）
  name: string;          // 英語名（小文字・アンダースコア）: "pound"
  nameJa: string;        // 日本語名: "ひっかく"
  animationId: number;   // 0x01–0xA5（IDと同値）
  effect: number;        // エフェクトID (0x00–0x56)
  power: number;         // 0–250（0=変化技）
  type: PokemonType;     // Gen1 15タイプ
  accuracy: number;      // 0–100（0=必中）
  pp: number;            // 1–40
}
```

### 3-3. JSON出力フォーマット

```json
[
  {
    "id": 1,
    "name": "pound",
    "nameJa": "はたく",
    "animationId": 1,
    "effect": 0,
    "power": 40,
    "type": "normal",
    "accuracy": 100,
    "pp": 35
  },
  {
    "id": 7,
    "name": "fire_punch",
    "nameJa": "ほのおのパンチ",
    "animationId": 7,
    "effect": 4,
    "power": 75,
    "type": "fire",
    "accuracy": 100,
    "pp": 15
  }
]
```

### 3-4. 主要エフェクトID（代表値）

| エフェクトID | 定数名 | 説明 |
|-------------|-------|------|
| 0x00 | NO_ADDITIONAL_EFFECT | 追加効果なし |
| 0x04 | BURN_SIDE_EFFECT1 | 10%やけど |
| 0x05 | FREEZE_SIDE_EFFECT1 | 10%こおり |
| 0x06 | PARALYZE_SIDE_EFFECT1 | 10%まひ |
| 0x20 | SLEEP_EFFECT | 必ずねむり |
| 0x26 | OHKO_EFFECT | 一撃必殺 |
| 0x29 | SPECIAL_DAMAGE_EFFECT | 固定ダメージ（ナイトヘッド等） |
| 0x50 | HYPER_BEAM_EFFECT | リチャージ必要 |

### 3-5. タイプ定数とPokemonTypeのマッピング

pokered のタイプ定数（バイト値）から本プロジェクトの文字列タイプへの変換：

| pokered値 | 定数名 | PokemonType |
|-----------|-------|-------------|
| 0x00 | NORMAL | "normal" |
| 0x01 | FIGHTING | "fighting" |
| 0x02 | FLYING | "flying" |
| 0x03 | POISON | "poison" |
| 0x04 | GROUND | "ground" |
| 0x05 | ROCK | "rock" |
| 0x07 | BUG | "bug" |
| 0x08 | GHOST | "ghost" |
| 0x14 | FIRE | "fire" |
| 0x15 | WATER | "water" |
| 0x16 | GRASS | "grass" |
| 0x17 | ELECTRIC | "electric" |
| 0x18 | PSYCHIC_TYPE | "psychic" |
| 0x19 | ICE | "ice" |
| 0x1A | DRAGON | "dragon" |

### 3-6. 変換スクリプト仕様

| 項目 | 値 |
|------|-----|
| 入力 | `legacy/pokered/data/moves/moves.asm` |
| 出力 | `frontend/src/game/data/moves.json` |
| 言語 | Python 3.11+ |
| 件数 | 165件（ID 1〜165、ID 0 の NO_MOVE は除外） |

## 4. 受入基準

- **AC-1**: moves.json に165件のエントリが存在する（id 1〜165）
- **AC-2**: id=1（POUND）: power=40, type="normal", accuracy=100, pp=35, effect=0
- **AC-3**: id=7（FIRE_PUNCH）: power=75, type="fire", effect=4（BURN_SIDE_EFFECT1）
- **AC-4**: id=9（THUNDERPUNCH）: type="electric", effect=6（PARALYZE_SIDE_EFFECT1）
- **AC-5**: 全技の pp が 1〜40 の範囲内
- **AC-6**: power=0 の技（変化技）が存在し、effect が 0 以外であること
- **AC-7**: 全技の type が Gen1 の15タイプのいずれか

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/data/moves-data.test.ts` | スキーマ検証、件数、範囲チェック、AC-2〜AC-7 |
| 現新 | `tests/pokered-parity/moves-parity.test.ts` | pokered の全165技とバイト単位で突合 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/data/moves.json` | 165技のデータ |
| `legacy/scripts/convert_moves.py` | 変換スクリプト |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成（data/moves/moves.asm 解析済み。MOVE_LENGTH=6バイト確認） | Claude Code |
