# ANALYSIS-TYPE-effectiveness.md

## 解析対象

- **ファイル**: `legacy/pokered/data/types/type_matchups.asm`
- **関数/ラベル**: `TypeEffects` テーブル
- **補助**: `engine/battle/core.asm` — `AdjustDamageForMoveType` (L5075)
- **解析日**: 2026-02-22

---

## 目的

技のタイプと防御ポケモンのタイプの組み合わせで決まる相性倍率データを保持する。
`AdjustDamageForMoveType` がシーケンシャルスキャンで参照し、倍率を乗算する。

---

## テーブル構造

```asm
TypeEffects:
;  attacker,  defender,  effectiveness
db TYPE_A,    TYPE_B,    MULTIPLIER
...
db -1   ; 終端マーカー
```

各エントリは3バイト。
テーブルに存在しない組み合わせはデフォルト（×1.0）として扱われる（エントリなし = ×1.0）。

---

## 定数値

| 定数名 | 値 | 実効倍率 | 説明 |
|--------|-----|---------|------|
| `SUPER_EFFECTIVE` | 20 | ×2.0 | `÷10` して適用 |
| `NOT_VERY_EFFECTIVE` | 5 | ×0.5 | `÷10` して適用 |
| `NO_EFFECT` | 0 | ×0.0 | `÷10` して適用。移動が外れ扱いになる |

---

## テーブル全エントリ（82件）

| # | 攻撃タイプ | 防御タイプ | 倍率 | 備考 |
|---|-----------|-----------|------|------|
| 1 | water | fire | 2.0 | |
| 2 | fire | grass | 2.0 | |
| 3 | fire | ice | 2.0 | |
| 4 | grass | water | 2.0 | |
| 5 | electric | water | 2.0 | |
| 6 | water | rock | 2.0 | |
| 7 | ground | flying | 0.0 | |
| 8 | water | water | 0.5 | |
| 9 | fire | fire | 0.5 | |
| 10 | electric | electric | 0.5 | |
| 11 | ice | ice | 0.5 | |
| 12 | grass | grass | 0.5 | |
| 13 | psychic | psychic | 0.5 | |
| 14 | fire | water | 0.5 | |
| 15 | grass | fire | 0.5 | |
| 16 | water | grass | 0.5 | |
| 17 | electric | grass | 0.5 | |
| 18 | normal | rock | 0.5 | |
| 19 | normal | ghost | 0.0 | |
| 20 | ghost | ghost | 2.0 | |
| 21 | fire | bug | 2.0 | |
| 22 | fire | rock | 0.5 | |
| 23 | water | ground | 2.0 | |
| 24 | electric | ground | 0.0 | |
| 25 | electric | flying | 2.0 | |
| 26 | grass | ground | 2.0 | |
| 27 | grass | bug | 0.5 | |
| 28 | grass | poison | 0.5 | |
| 29 | grass | rock | 2.0 | |
| 30 | grass | flying | 0.5 | |
| 31 | ice | water | 0.5 | |
| 32 | ice | grass | 2.0 | |
| 33 | ice | ground | 2.0 | |
| 34 | ice | flying | 2.0 | |
| 35 | fighting | normal | 2.0 | |
| 36 | fighting | poison | 0.5 | |
| 37 | fighting | flying | 0.5 | |
| 38 | fighting | psychic | 0.5 | |
| 39 | fighting | bug | 0.5 | |
| 40 | fighting | rock | 2.0 | |
| 41 | fighting | ice | 2.0 | |
| 42 | fighting | ghost | 0.0 | |
| 43 | poison | grass | 2.0 | |
| 44 | poison | poison | 0.5 | |
| 45 | poison | ground | 0.5 | |
| 46 | poison | bug | 2.0 | |
| 47 | poison | rock | 0.5 | |
| 48 | poison | ghost | 0.5 | |
| 49 | ground | fire | 2.0 | |
| 50 | ground | electric | 2.0 | |
| 51 | ground | grass | 0.5 | |
| 52 | ground | bug | 0.5 | |
| 53 | ground | rock | 2.0 | |
| 54 | ground | poison | 2.0 | |
| 55 | flying | electric | 0.5 | |
| 56 | flying | fighting | 2.0 | |
| 57 | flying | bug | 2.0 | |
| 58 | flying | grass | 2.0 | |
| 59 | flying | rock | 0.5 | |
| 60 | psychic | fighting | 2.0 | |
| 61 | psychic | poison | 2.0 | |
| 62 | bug | fire | 0.5 | |
| 63 | bug | grass | 2.0 | |
| 64 | bug | fighting | 0.5 | |
| 65 | bug | flying | 0.5 | |
| 66 | bug | psychic | 2.0 | |
| 67 | bug | ghost | 0.5 | |
| 68 | bug | poison | 2.0 | |
| 69 | rock | fire | 2.0 | |
| 70 | rock | fighting | 0.5 | |
| 71 | rock | ground | 0.5 | |
| 72 | rock | flying | 2.0 | |
| 73 | rock | bug | 2.0 | |
| 74 | rock | ice | 2.0 | |
| 75 | ghost | normal | 0.0 | **Gen1バグ** (本来は×1.0のはずが NO_EFFECT) |
| 76 | ghost | psychic | 0.0 | **Gen1バグ** (本来は×2.0のはずが NO_EFFECT) |
| 77 | fire | dragon | 0.5 | |
| 78 | water | dragon | 0.5 | |
| 79 | electric | dragon | 0.5 | |
| 80 | grass | dragon | 0.5 | |
| 81 | ice | dragon | 2.0 | |
| 82 | dragon | dragon | 2.0 | |

**合計: 82エントリ**（終端マーカー `-1` を除く）

---

## Gen1 バグ仕様

pokered の type_matchups.asm には2件のバグエントリが存在する。

| # | 攻撃 | 防御 | pokered の値 | 正規 Gen2+ の値 |
|---|------|------|-------------|-----------------|
| 75 | ghost | normal | 0.0 (NO_EFFECT) | 1.0 (通常) |
| 76 | ghost | psychic | 0.0 (NO_EFFECT) | 2.0 (こうかばつぐん) |

**エントリ76 (ghost→psychic = NO_EFFECT) は特に有名なバグ**:
本来 ghost はエスパーに抜群 (×2.0) のはずだが、Gen1 では NO_EFFECT となっているため
ゴーストタイプの技はエスパーポケモンに当たらない（技外れ扱い）。

---

## self-matchup 一覧（自タイプ vs 自タイプ）

| タイプ | 自タイプ相性 | テーブル上の根拠 |
|--------|------------|----------------|
| normal | 1.0 (デフォルト) | エントリなし |
| fire | 0.5 | エントリ9 |
| water | 0.5 | エントリ8 |
| electric | 0.5 | エントリ10 |
| grass | 0.5 | エントリ12 |
| ice | 0.5 | エントリ11 |
| fighting | 1.0 (デフォルト) | エントリなし |
| poison | 0.5 | エントリ44 |
| ground | 1.0 (デフォルト) | エントリなし |
| flying | 1.0 (デフォルト) | エントリなし |
| psychic | 0.5 | エントリ13 |
| bug | 1.0 (デフォルト) | エントリなし |
| rock | 1.0 (デフォルト) | エントリなし |
| ghost | 2.0 | エントリ20 |
| dragon | 2.0 | エントリ82 |

---

## AdjustDamageForMoveType の処理フロー（TypeScript擬似コード）

```typescript
function adjustDamageForMoveType(
  damage: number,
  moveType: PokemonType,
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[]
): { damage: number; missed: boolean } {
  // STAB
  if (attackerTypes.includes(moveType)) {
    damage = Math.floor(damage + Math.floor(damage / 2));
    // ≡ Math.floor(damage * 3 / 2)
  }

  // タイプ相性（テーブルをシーケンシャルスキャン）
  for (const entry of TYPE_EFFECTS_TABLE) {
    if (entry.attacker === moveType && defenderTypes.includes(entry.defender)) {
      damage = Math.floor(damage * entry.rawValue / 10);
      // rawValue: SUPER_EFFECTIVE=20, NOT_VERY_EFFECTIVE=5, NO_EFFECT=0
      if (damage === 0) return { damage: 0, missed: true };
    }
  }

  return { damage, missed: false };
}
```

---

## 実装への示唆

1. `TYPE_CHART` は `Record<PokemonType, Partial<Record<PokemonType, number>>>` として定義し、
   エントリのない組み合わせはデフォルト `1.0` として扱う
2. `getEffectiveness` では dual type の場合に順次乗算（pokered 準拠）
3. Gen1 バグ（ghost→normal=0, ghost→psychic=0）は意図的に再現する
4. テーブルのエントリ数チェック: **82件**
