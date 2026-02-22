# SPEC-GEN2-003: Gen2 ポケモンデータ

## メタ情報
| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-GEN2-003 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 3 |
| 優先度 | MUST |
| 関連仕様 | SPEC-DATA-001, SPEC-GEN2-001, SPEC-GEN2-002 |

## 1. 概要

Gen2 で追加された 100 種族（#152 チコリータ〜#251 セレビィ）のベースデータを定義する。Dark/Steel タイプと specialAttack/specialDefense 分離に対応した JSON スキーマ。

## 2. pokecrystal 出典
| 項目 | 値 |
|------|-----|
| ファイル | `pokecrystal/data/pokemon/base_stats/*.asm` |

## 3. 仕様内容

### 3-1. JSON スキーマ（Gen2 拡張）

```typescript
interface PokemonGen2 {
  id: number;           // 152-251
  name: string;         // 英名
  nameJa: string;       // 和名
  types: [PokemonType] | [PokemonType, PokemonType];
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    speed: number;
    specialAttack: number;
    specialDefense: number;
  };
  catchRate: number;
  baseExp: number;
  growthRate: GrowthRate;
}
```

### 3-2. MVP 対象ポケモン（御三家 + ジョウト序盤）

MVP では全100種ではなく、ジョウト御三家進化系統 + 代表的な新タイプポケモンを含む。

| ID | 名前 | タイプ | HP | Atk | Def | Spd | SpA | SpD |
|----|------|--------|-----|-----|-----|-----|-----|-----|
| 152 | チコリータ | grass | 45 | 49 | 65 | 45 | 49 | 65 |
| 155 | ヒノアラシ | fire | 39 | 52 | 43 | 65 | 60 | 50 |
| 158 | ワニノコ | water | 50 | 65 | 64 | 43 | 44 | 48 |
| 175 | トゲピー | normal | 35 | 20 | 65 | 20 | 40 | 65 |
| 196 | エーフィ | psychic | 65 | 65 | 60 | 110 | 130 | 95 |
| 197 | ブラッキー | dark | 95 | 65 | 110 | 65 | 60 | 130 |
| 208 | ハガネール | steel/ground | 75 | 85 | 200 | 30 | 55 | 65 |
| 212 | ハッサム | bug/steel | 70 | 130 | 100 | 65 | 55 | 80 |
| 248 | バンギラス | rock/dark | 100 | 134 | 110 | 61 | 95 | 100 |
| 249 | ルギア | psychic/flying | 106 | 90 | 130 | 110 | 90 | 154 |
| 250 | ホウオウ | fire/flying | 106 | 130 | 90 | 90 | 110 | 154 |
| 251 | セレビィ | psychic/grass | 100 | 100 | 100 | 100 | 100 | 100 |

## 4. 受入基準

- **AC-1**: チコリータ(id=152) が取得可能、types=['grass']
- **AC-2**: ブラッキー(id=197) の types に 'dark' を含む
- **AC-3**: ハガネール(id=208) の types が ['steel', 'ground']
- **AC-4**: ハッサム(id=212) の specialAttack(55) ≠ specialDefense(80)
- **AC-5**: 全Gen2ポケモンの baseStats に specialAttack, specialDefense が存在

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/data/pokemon-gen2-data.test.ts` | AC-1〜AC-5 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/data/pokemon-gen2.json` | Gen2ポケモンデータ |
| `frontend/src/game/utils/PokemonFactory.ts` | Gen2データ読込対応 |

## 7. 更新履歴
| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成 | Claude Code |
