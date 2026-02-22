# ANALYSIS-BATTLE-damage-calculation.md

## 解析対象

- **ファイル**: `legacy/pokered/engine/battle/core.asm`
- **関数/ラベル**: `CalculateDamage` (L4299), `AdjustDamageForMoveType` (L5075), `RandomizeDamage` (L5420), `GetDamageVarsForPlayerAttack` (L4030)
- **解析日**: 2026-02-22

---

## 目的

ポケモンバトルにおけるダメージ計算全体を実行する。以下の4ルーティンが連携して最終ダメージを返す。

```
GetDamageVarsForPlayerAttack → CalculateDamage → AdjustDamageForMoveType → RandomizeDamage
```

---

## 入力（CalculateDamage）

| レジスタ | 内容 |
|---------|------|
| `b` | 攻撃側のステータス値（こうげき or とくしゅ） |
| `c` | 防御側のステータス値（ぼうぎょ or とくしゅ） |
| `d` | 技の基本威力（0 = 変化技） |
| `e` | 攻撃側のレベル（急所時は呼び出し前に2倍済） |

---

## 処理フロー（ステップごと）

### ① GetDamageVarsForPlayerAttack (L4030-L4140)

```
wDamage を 0 に初期化
d ← wPlayerMovePower （技威力、0なら即return）
タイプ判定: SPECIAL以上 → Special技、未満 → Physical技
  Physical: bc ← 敵のbougyou (リフレクト時×2)
  Special: bc ← 敵のtokushu (ひかりのかべ時×2)
急所ヒット時: 攻防ステータスをパーティの基本値にリセット（補正打消し）
大きい数のとき: b/c が非ゼロなら attack/defense をそれぞれ /4 でスケール
e ← wBattleMonLevel （急所ヒット時は sla e で×2）
```

### ② CalculateDamage (L4299-L4465)

```asm
; 1. level × 2
;    (e = level, hl = 3バイトの除算バッファ)
;    16ビット積を3バイトバッファに格納

; 2. ÷ 5 (整数除算、端数切捨て)

; 3. + 2  [inc [hl] × 2]

; 4. × power  (3バイト乗算)

; 5. × attack (b)

; 6. ÷ defense (c)

; 7. ÷ 50

; 8. 上限キャップ: wDamage ≤ 997 (MAX_NEUTRAL_DAMAGE - MIN_NEUTRAL_DAMAGE)

; 9. + MIN_NEUTRAL_DAMAGE (= 2)  [add MIN_NEUTRAL_DAMAGE]
```

**計算式（TypeScript擬似コード）**：

```typescript
let d = Math.floor((2 * level) / 5) + 2;
d = Math.floor(d * power * attack / defense);
d = Math.floor(d / 50);
d = Math.min(d, 997);  // キャップ
d = d + 2;             // + MIN_NEUTRAL_DAMAGE
// → wDamage に格納
```

**特殊ケース**:
- `power === 0` (変化技): `ret z` で即リターン (ダメージ0)
- `EXPLODE_EFFECT` (じばく/だいばくはつ): defense を `/2` して最低1に
- `OHKO_EFFECT` (いっかくひっさつ): 別処理 (JumpToOHKOMoveEffect)

---

### ③ AdjustDamageForMoveType (L5075-L5185)

```
STAB 判定:
  moveType == attackerType1 or attackerType2 の場合:
    damage = floor(damage + floor(damage / 2))  // ≡ floor(damage * 3 / 2)
    BIT_STAB_DAMAGE をセット

TypeEffects テーブルをシーケンシャルスキャン:
  マッチするエントリ (moveType, defenderType1 or defenderType2):
    damage = floor(damage × tableValue / 10)
    ※ tableValue: SUPER_EFFECTIVE=20, NOT_VERY_EFFECTIVE=5, NO_EFFECT=0
    damage が 0 になった場合 → wMoveMissed = 1 (技外れ扱い)
```

### ④ RandomizeDamage (L5420-L5454)

```
damage ≤ 1 の場合 → 乱数化をスキップ (damage そのまま返す)
それ以外:
  multiplier = BattleRandom() を [217, 255] の範囲になるまでリトライ
  damage = floor(damage × multiplier / 255)
```

---

## 出力

- `wDamage`: 最終ダメージ値（16ビット、実質 1〜999）
- 非ゼロかつ非キャリーで返る（caller が判定に利用）

---

## 計算式（総合 TypeScript 表現）

```typescript
function calculateDamage(input: DamageInput): number {
  const { level, power, attack, defense, stab, effectiveness, randomFactor, isCritical } = input;

  if (power === 0) return 0;
  if (effectiveness === 0) return 0;

  const effectiveLevel = isCritical ? level * 2 : level;

  let damage = Math.floor((2 * effectiveLevel) / 5) + 2;
  damage = Math.floor(damage * power * attack / defense);
  damage = Math.floor(damage / 50);
  damage = Math.min(damage, 997);
  damage = damage + 2;

  // STAB: floor(damage * 3 / 2) ← srl+rr+add hl,bc と等価
  if (stab) damage = Math.floor(damage * 3 / 2);

  // タイプ相性: floor(damage * tableValue / 10)
  // effectiveness = 0.0 / 0.5 / 1.0 / 2.0 / 4.0 として渡す
  damage = Math.floor(damage * effectiveness);

  // 乱数: damage ≤ 1 はスキップ
  if (damage > 1) {
    const rand = randomFactor ?? ((Math.floor(Math.random() * 39) + 217) / 255);
    damage = Math.floor(damage * rand);
  }

  if (damage === 0) damage = 1;
  return damage;
}
```

> **注意**: SPEC-BATTLE-001 の `randomFactor` は 0.85〜1.0 の `float` として渡す仕様だが、
> pokered の乱数は `[217, 255] / 255 = [0.851, 1.0]` の離散値である。
> テストでは `randomFactor: 1.0` = multiplier 255 (= 最大) を使って乱数影響を除外する。

---

## ⚠️ SPEC-BATTLE-001 受入基準の誤り

pokered のアセンブリコードを元に AC-1〜AC-3 を再計算した結果、仕様書の値が誤っていることを確認した。

### AC-1 (Lv5, Power40, Atk52, Def35, STAB=false, Eff=1.0, Rand=1.0)

```
Step 1: floor(2 * 5 / 5) + 2 = 2 + 2 = 4
Step 2: floor(4 * 40 * 52 / 35) = floor(8320 / 35) = floor(237.71) = 237
Step 3: floor(237 / 50) + 2 = 4 + 2 = 6
STAB: なし
Eff : 1.0 → floor(6 * 1.0) = 6
Rand: 1.0 → floor(6 * 1.0) = 6
→ 正しい値 = 6 (仕様書: 11 ← 誤り)
```

仕様書コメントの計算過程 (`237/50+2=6.74→6`) も 6 を示しており、最終値 11 は誤記。
`[注: 実際のpokered実装に基づく端数処理を検証]` の注釈があることから、未検証のまま残っていたと推測。

### AC-2 (AC-1 + STAB=true)

```
base = 6 (AC-1より)
STAB: floor(6 * 3 / 2) = 9
→ 正しい値 = 9 (仕様書: 16 ← 誤り、仕様書は base=11 で計算)
```

### AC-3 (AC-1 + Eff=2.0)

```
base = 6 (AC-1より)
Eff=2.0: floor(6 * 2.0) = 12
→ 正しい値 = 12 (仕様書: 22 ← 誤り、仕様書は base=11 で計算)
```

### AC-4〜AC-8 は正しい

| AC | 仕様書 | 計算値 | 判定 |
|----|--------|--------|------|
| AC-4 (Eff=0.0) | 0 | 0 | ✅ |
| AC-5 (Lv1/P10/A5/D200/Eff0.5/Rand0.85) | 1 | 1 | ✅ |
| AC-6 (Power=0) | 0 | 0 | ✅ |
| AC-7 (max params) | ≤999の正整数 | 999 (cap) | ✅ |

---

## 定数

| 定数名 | 値 | 意味 |
|--------|-----|------|
| `MIN_NEUTRAL_DAMAGE` | 2 | 加算される最低ダメージ保証ベース |
| `MAX_NEUTRAL_DAMAGE` | 999 | 最大ダメージ |
| `85 percent` | 217 | `floor(0.85 × 256)` 乱数下限値 |
| `SUPER_EFFECTIVE` | 20 | 倍率テーブル値 (÷10 = 2.0) |
| `NOT_VERY_EFFECTIVE` | 5 | 倍率テーブル値 (÷10 = 0.5) |
| `NO_EFFECT` | 0 | 倍率テーブル値 (÷10 = 0.0) |

---

## TODO（仕様書更新依頼）

- [ ] SPEC-BATTLE-001 AC-1 を `6` に修正
- [ ] SPEC-BATTLE-001 AC-2 を `9` に修正
- [ ] SPEC-BATTLE-001 AC-3 を `12` に修正
- [ ] SPEC-BATTLE-001 3-1節の `calculateDamage` 実装を `Math.min(damage, 997) + 2` 形式に更新
- [ ] `randomFactor` の仕様を `0.85-1.0` ではなく `217/255 ≈ 0.851 - 1.0` と補記
