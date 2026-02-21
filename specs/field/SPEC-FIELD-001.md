# SPEC-FIELD-001: エンカウント判定

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-FIELD-001 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |
| 関連仕様 | SPEC-DATA-001 |

## 1. 概要

草むら（または水上）を歩行中の野生ポケモンエンカウント発生判定と、出現ポケモン・レベルの決定ロジックを定義する。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `engine/battle/wild_encounters.asm` |
| 関数/ラベル | `TryDoWildEncounter` (L19–89) |
| 補助 | `data/wild/probabilities.asm` — `WildMonEncounterSlotChances` |
| 補助 | `engine/overworld/wild_mons.asm` — データ読み込みロジック |
| 補助 | `data/wild/grass_water.asm` — マップ別エンカウントテーブル |

### 原文抜粋

```asm
; TryDoWildEncounter (wild_encounters.asm L49-89):
;   hRandomAdd を encounterRate と比較
;   if random >= encounterRate → no encounter
;   WildMonEncounterSlotChances の累積確率テーブルで slot 決定（線形サーチ）
;   slot に対応する (level, species) を草むら/水テーブルから読む
;   repel が有効な場合: wildLevel < partyLeaderLevel なら弾く

; WildMonEncounterSlotChances (data/wild/probabilities.asm):
;   累積確率  51, 102, 141, 166, 191, 216, 229, 242, 253, 256
;   slot ID   0,  1,   2,   3,   4,   5,   6,   7,   8,   9
```

## 3. 仕様内容

### 3-1. 型定義

```typescript
interface WildSlot {
  level: number;      // 1–100（固定値、ランダムではない）
  speciesId: number;  // ポケモンID (1–151)
}

interface MapWildData {
  grassRate: number;    // 草むらエンカウント率 (0–255)。0 = 出ない
  waterRate: number;    // 水上エンカウント率 (0–255)。0 = 出ない
  grassSlots: WildSlot[]; // 10スロット固定
  waterSlots: WildSlot[]; // 10スロット固定
}

interface EncounterInput {
  mapWild: MapWildData;
  isWaterTile: boolean;
  repelActive: boolean;
  partyLeaderLevel: number;
  /** テスト用乱数固定 */
  rand1?: number;  // エンカウント判定 (0–255)
  rand2?: number;  // スロット選択 (0–255)
}

interface EncounterResult {
  encountered: boolean;
  slot?: WildSlot;
}
```

### 3-2. スロット累積確率テーブル

| スロット | 累積確率 | 個別確率 | 備考 |
|---------|---------|---------|------|
| 0 | 51 | 51/256 ≈ 19.9% | 最高確率 |
| 1 | 102 | 51/256 ≈ 19.9% | 最高確率 |
| 2 | 141 | 39/256 ≈ 15.2% | |
| 3 | 166 | 25/256 ≈ 9.8% | |
| 4 | 191 | 25/256 ≈ 9.8% | |
| 5 | 216 | 25/256 ≈ 9.8% | |
| 6 | 229 | 13/256 ≈ 5.1% | |
| 7 | 242 | 13/256 ≈ 5.1% | |
| 8 | 253 | 11/256 ≈ 4.3% | |
| 9 | 256 | 3/256 ≈ 1.2% | 最低確率 |

```typescript
const ENCOUNTER_SLOT_THRESHOLDS = [51, 102, 141, 166, 191, 216, 229, 242, 253, 256];

function selectSlotIndex(rand2: number): number {
  for (let i = 0; i < ENCOUNTER_SLOT_THRESHOLDS.length; i++) {
    if (rand2 < ENCOUNTER_SLOT_THRESHOLDS[i]) return i;
  }
  return 9; // フォールバック
}
```

### 3-3. エンカウント判定アルゴリズム（tryEncounter）

```typescript
function tryEncounter(input: EncounterInput): EncounterResult {
  const { mapWild, isWaterTile, repelActive, partyLeaderLevel } = input;
  const rate = isWaterTile ? mapWild.waterRate : mapWild.grassRate;
  const slots = isWaterTile ? mapWild.waterSlots : mapWild.grassSlots;

  if (rate === 0) return { encountered: false };

  // Step 1: エンカウント率チェック（random >= rate なら遭遇なし）
  const rand1 = input.rand1 ?? Math.floor(Math.random() * 256);
  if (rand1 >= rate) return { encountered: false };

  // Step 2: スロット選択（累積確率テーブルで線形サーチ）
  const rand2 = input.rand2 ?? Math.floor(Math.random() * 256);
  const slotIndex = selectSlotIndex(rand2);
  const slot = slots[slotIndex];

  // Step 3: リピエルフィルタ（wild < leader なら弾く）
  if (repelActive && slot.level < partyLeaderLevel) {
    return { encountered: false };
  }

  return { encountered: true, slot };
}
```

### 3-4. マップ別エンカウントデータ（MVPスコープ）

| マップ | grassRate | スロット0 | スロット1 | 備考 |
|--------|-----------|---------|---------|------|
| マサラタウン | 0 | — | — | エンカウントなし |
| 1番道路 | 25 | LV2 コラッタ | LV2 コラッタ | Route 1 |
| トキワシティ | 0 | — | — | エンカウントなし |
| トキワの森 | 25 | LV3 キャタピー | LV3 ビードル | Viridian Forest |
| ニビシティ | 0 | — | — | エンカウントなし |

## 4. 受入基準

- **AC-1**: rate=0 のマップ → 常に encountered=false
- **AC-2**: rand1=0, rate=25 → rand1 < rate → 遭遇判定へ進む
- **AC-3**: rand1=25, rate=25 → rand1 >= rate → encountered=false
- **AC-4**: rand2=0 → slotIndex=0（cumulative=51 > 0）
- **AC-5**: rand2=50 → slotIndex=0（cumulative=51 > 50）
- **AC-6**: rand2=51 → slotIndex=1（cumulative=102 > 51）
- **AC-7**: repelActive=true, partyLeaderLevel=10, slot.level=5 → encountered=false
- **AC-8**: repelActive=true, partyLeaderLevel=5, slot.level=5 → encountered=true（level >= leader は通る）
- **AC-9**: rand2=255 → slotIndex=9（最後のスロット）

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/field/encounter.test.ts` | AC-1〜AC-9 の個別検証 |
| 現新 | `tests/pokered-parity/encounter-parity.test.ts` | 累積確率テーブルの全10エントリ突合 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/EncounterSystem.ts` | tryEncounter(), selectSlotIndex() |
| `frontend/src/game/data/wild-mons.json` | マップ別エンカウントデータ |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成（engine/battle/wild_encounters.asm 解析済み） | Claude Code |
