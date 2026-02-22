# SPEC-GEN2-001: ダーク・はがねタイプ追加 + タイプ相性表更新

## メタ情報
| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-GEN2-001 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 3 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-002 |

## 1. 概要

金銀（Gen2）で追加された「あく（Dark）」「はがね（Steel）」タイプを追加し、タイプ相性表を 15→17 タイプに拡張する。Gen1 バグ（ゴースト→エスパー=0.0）は Gen2 で修正される。

## 2. pokered/pokecrystal 出典
| 項目 | 値 |
|------|-----|
| ファイル | `pokecrystal/data/types/type_matchups.asm` |
| 関数/ラベル | `TypeMatchups` |

## 3. 仕様内容

### 3-1. 新タイプ定義

```typescript
const GEN2_TYPES = [
  ...GEN1_TYPES,  // 15タイプ
  'dark',         // あく
  'steel',        // はがね
] as const;
```

### 3-2. あく（Dark）タイプ相性

| 攻撃→防御 | 倍率 | 備考 |
|-----------|------|------|
| Dark → Psychic | 2.0 | 超効果 |
| Dark → Ghost | 2.0 | 超効果 |
| Dark → Dark | 0.5 | いまひとつ |
| Dark → Fighting | 0.5 | いまひとつ |
| Dark → Steel | 0.5 | いまひとつ |
| 他 → Dark（防御時）: Fighting→Dark=2.0, Bug→Dark=2.0 | | |
| Psychic → Dark | 0.0 | 無効 |

### 3-3. はがね（Steel）タイプ相性

| 攻撃→防御 | 倍率 |
|-----------|------|
| Steel → Ice | 2.0 |
| Steel → Rock | 2.0 |
| Steel → Steel | 0.5 |
| Steel → Fire | 0.5 |
| Steel → Water | 0.5 |
| Steel → Electric | 0.5 |
| 他 → Steel（防御時）: Poison→Steel=0.0 | |
| Fire→Steel=2.0, Fighting→Steel=2.0, Ground→Steel=2.0 | |

### 3-4. Gen1→Gen2 バグ修正

| 変更 | Gen1 | Gen2 |
|------|------|------|
| Ghost → Psychic | 0.0 (バグ) | 2.0 (修正) |
| Bug → Poison | 2.0 | 0.5 (修正) |
| Poison → Bug | 2.0 | 1.0 (修正) |
| Ice → Fire | 1.0 | 0.5 (追加) |

## 4. 受入基準

- **AC-1**: Dark → Psychic = 2.0（超効果）
- **AC-2**: Psychic → Dark = 0.0（無効）
- **AC-3**: Steel → Ice = 2.0（超効果）
- **AC-4**: Poison → Steel = 0.0（無効）
- **AC-5**: Ghost → Psychic = 2.0（Gen1バグ修正確認）
- **AC-6**: Fighting → Dark = 2.0, Bug → Dark = 2.0
- **AC-7**: Fire → Steel = 2.0, Fighting → Steel = 2.0, Ground → Steel = 2.0
- **AC-8**: 全17タイプが PokemonType に含まれる

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/type-effectiveness-gen2.test.ts` | AC-1〜AC-8 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/types/Pokemon.ts` | GEN2_TYPES 追加 |
| `frontend/src/game/data/type-chart-gen2.json` | 17×17 相性表 |
| `frontend/src/game/systems/TypeChart.ts` | Gen2モード対応 |

## 7. 更新履歴
| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成 | Claude Code |
