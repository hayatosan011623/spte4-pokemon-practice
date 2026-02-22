# SPEC-GEN2-002: とくこう・とくぼう分離

## メタ情報
| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-GEN2-002 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 3 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-001, SPEC-DATA-001 |

## 1. 概要

Gen1 の単一「とくしゅ（special）」ステータスを、Gen2 では「とくこう（Sp.Atk）」と「とくぼう（Sp.Def）」に分離する。ダメージ計算時に攻撃側は Sp.Atk、防御側は Sp.Def を使用する。

## 2. pokecrystal 出典
| 項目 | 値 |
|------|-----|
| ファイル | `pokecrystal/data/pokemon/base_stats/` |
| 補助 | `pokecrystal/engine/battle/core.asm` — ダメージ計算 |

## 3. 仕様内容

### 3-1. BaseStats 変更

```typescript
// Gen1
interface BaseStatsGen1 {
  hp: number; attack: number; defense: number;
  speed: number; special: number;
}

// Gen2（新）
interface BaseStats {
  hp: number; attack: number; defense: number;
  speed: number; specialAttack: number; specialDefense: number;
}
```

### 3-2. Gen1→Gen2 変換ルール

Gen1 ポケモン（#001-#151）の場合:
- `specialAttack = special`（Gen1の値をそのまま引き継ぐ）
- `specialDefense = special`（Gen1の値をそのまま引き継ぐ）

※ 一部の Gen1 ポケモンは Gen2 で Sp.Atk/Sp.Def が異なる値になるが、MVPでは同一値とする。

### 3-3. ダメージ計算への影響

```typescript
// Gen1: 特殊技はattacker.special vs defender.special
// Gen2: 特殊技はattacker.specialAttack vs defender.specialDefense
const cat = moveCategory(move.type);
const atk = cat === 'physical' ? attacker.attack : attacker.specialAttack;
const def = cat === 'physical' ? defender.defense : defender.specialDefense;
```

### 3-4. BattleMon インターフェース変更

```typescript
interface BattleMon {
  // ... 既存フィールド
  attack: number;
  defense: number;
  speed: number;
  specialAttack: number;   // Gen2: 旧 special を分離
  specialDefense: number;  // Gen2: 旧 special を分離
  // special は後方互換のため残す（= specialAttack と同値）
}
```

## 4. 受入基準

- **AC-1**: Gen1ポケモン（ゼニガメ）の specialAttack === specialDefense === 旧 special (50)
- **AC-2**: Gen2ポケモン（チコリータ）で specialAttack (49) ≠ specialDefense (65)
- **AC-3**: 特殊技ダメージ計算が attacker.specialAttack を使用
- **AC-4**: 特殊技防御計算が defender.specialDefense を使用
- **AC-5**: 物理技は attack/defense を使用（変更なし）

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/special-split.test.ts` | AC-1〜AC-5 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/types/Pokemon.ts` | BaseStats に specialAttack/specialDefense 追加 |
| `frontend/src/game/types/GameState.ts` | BattleMon に specialAttack/specialDefense 追加 |
| `frontend/src/game/scenes/BattleScene.ts` | ダメージ計算で分離ステータス使用 |
| `frontend/src/game/utils/PokemonFactory.ts` | makeBattleMon で分離ステータス計算 |

## 7. 更新履歴
| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成 | Claude Code |
