/**
 * エンカウント判定システム
 *
 * @spec SPEC-FIELD-001
 * @see legacy/pokered/engine/battle/wild_encounters.asm — TryDoWildEncounter
 * @see legacy/pokered/data/wild/probabilities.asm — WildMonEncounterSlotChances
 */

export interface WildSlot {
  level: number;
  speciesId: number;
}

export interface MapWildData {
  grassRate: number;   // 0–255
  waterRate: number;   // 0–255
  grassSlots: WildSlot[]; // 10スロット固定
  waterSlots: WildSlot[]; // 10スロット固定
}

export interface EncounterInput {
  mapWild: MapWildData;
  isWaterTile: boolean;
  repelActive: boolean;
  partyLeaderLevel: number;
  /** テスト用乱数固定（省略時はランダム） */
  rand1?: number;
  rand2?: number;
}

export interface EncounterResult {
  encountered: boolean;
  slot?: WildSlot;
}

/**
 * 累積確率テーブル（pokered data/wild/probabilities.asm WildMonEncounterSlotChances）
 * スロット0〜9の累積確率 [51, 102, 141, 166, 191, 216, 229, 242, 253, 256]
 */
const SLOT_THRESHOLDS = [51, 102, 141, 166, 191, 216, 229, 242, 253, 256];

/**
 * rand2 からスロットインデックスを選択（pokered L54-62: 線形サーチ）
 * rand2 < cumulative → そのスロットを選択
 */
export function selectSlotIndex(rand2: number): number {
  for (let i = 0; i < SLOT_THRESHOLDS.length; i++) {
    if (rand2 < SLOT_THRESHOLDS[i]) return i;
  }
  return 9;
}

/**
 * Gen1 準拠エンカウント判定（pokered TryDoWildEncounter）
 *
 * @spec SPEC-FIELD-001
 *
 * 処理フロー:
 *   1. rate=0 → 遭遇なし
 *   2. rand1 >= rate → 遭遇なし（pokered: "nc, .CantEncounter2"）
 *   3. rand2 で累積確率テーブルからスロット選択
 *   4. リピエルが有効かつ wildLevel < partyLeaderLevel → 遭遇なし
 *   5. 遭遇確定
 */
export function tryEncounter(input: EncounterInput): EncounterResult {
  const { mapWild, isWaterTile, repelActive, partyLeaderLevel } = input;

  const rate = isWaterTile ? mapWild.waterRate : mapWild.grassRate;
  const slots = isWaterTile ? mapWild.waterSlots : mapWild.grassSlots;

  // Step 1: エンカウント率 0 → 遭遇なし
  if (rate === 0) return { encountered: false };

  // Step 2: エンカウント率チェック
  const rand1 = input.rand1 ?? Math.floor(Math.random() * 256);
  if (rand1 >= rate) return { encountered: false };

  // Step 3: スロット選択
  const rand2 = input.rand2 ?? Math.floor(Math.random() * 256);
  const slotIndex = selectSlotIndex(rand2);
  const slot = slots[slotIndex];

  // Step 4: リピエルフィルタ（wildLevel < leaderLevel → 弾く）
  if (repelActive && slot.level < partyLeaderLevel) {
    return { encountered: false };
  }

  // Step 5: 遭遇確定
  return { encountered: true, slot };
}
