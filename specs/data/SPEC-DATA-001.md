# SPEC-DATA-001: ポケモンデータスキーマ

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-DATA-001 |
| ステータス | APPROVED |
| 作成日 | 2025-XX-XX |
| 最終更新 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-001, SPEC-DATA-002（技データ） |

## 1. 概要

pokered の `data/pokemon/base_stats/*.asm` から抽出する151匹のポケモンデータのスキーマを定義する。変換スクリプトの入力仕様と、JSON出力のスキーマの両方を規定する。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `data/pokemon/base_stats/*.asm`（151ファイル） |
| 補助 | `constants/pokemon_constants.asm`, `data/pokemon/names.asm` |

### 原文抜粋（bulbasaur.asm）

```asm
	db DEX_BULBASAUR ; pokedex id

	db  45,  49,  49,  45,  65,  65
	;   Pokemon    HP  Atk Def Spd Spcl Spcl

	db GRASS, POISON ; type
	db 45 ; catch rate
	db 64 ; base exp
	; ...
```

## 3. 仕様内容

### 3-1. TypeScript 型定義

```typescript
interface Pokemon {
  id: number;           // 図鑑番号（1-151）
  name: string;         // 英名（小文字）: "bulbasaur"
  nameJa: string;       // 日本語名: "フシギダネ"
  types: [PokemonType] | [PokemonType, PokemonType]; // 1つ or 2つ
  baseStats: {
    hp: number;         // 1-255
    attack: number;     // 1-255
    defense: number;    // 1-255
    speed: number;      // 1-255
    special: number;    // 1-255（Gen1は とくこう=とくぼう）
  };
  catchRate: number;    // 捕獲率（1-255）
  baseExp: number;      // 基礎経験値
}
```

### 3-2. JSON出力フォーマット

```json
[
  {
    "id": 1,
    "name": "bulbasaur",
    "nameJa": "フシギダネ",
    "types": ["grass", "poison"],
    "baseStats": {
      "hp": 45,
      "attack": 49,
      "defense": 49,
      "speed": 45,
      "special": 65
    },
    "catchRate": 45,
    "baseExp": 64
  }
]
```

### 3-3. 変換スクリプト仕様

| 項目 | 値 |
|------|-----|
| 入力 | `legacy/pokered/data/pokemon/base_stats/*.asm` |
| 出力 | `frontend/src/game/data/pokemon.json` |
| 言語 | Python 3.11+ |
| 検証 | PokéAPI (`https://pokeapi.co/api/v2/pokemon/{id}`) との照合 |

## 4. 受入基準

- **AC-1**: pokemon.json に151件のエントリが存在する
- **AC-2**: id=1（フシギダネ）の種族値が hp=45, atk=49, def=49, spd=45, spc=65
- **AC-3**: id=150（ミュウツー）の種族値が hp=106, atk=110, def=90, spd=130, spc=154
- **AC-4**: 全ポケモンのtypesがGen1の15タイプのいずれか
- **AC-5**: 全ポケモンの baseStats が 1-255 の範囲内
- **AC-6**: PokéAPI の `base_stat` 値と全151匹×5ステータス = 755値が全て一致
- **AC-7**: types の順序が pokered と一致（第1タイプ、第2タイプの順）

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/data/pokemon-data.test.ts` | スキーマ検証、件数、範囲チェック |
| 現新 | `tests/pokered-parity/pokemon-data-parity.test.ts` | PokéAPI との完全突合 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/types/Pokemon.ts` | Pokemon 型定義 |
| `frontend/src/game/data/pokemon.json` | 151匹のデータ |
| `legacy/scripts/convert_pokemon.py` | 変換スクリプト |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2025-XX-XX | 初版作成 | Claude Code |
