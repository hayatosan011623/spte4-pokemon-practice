/**
 * SPEC-BATTLE-001: ダメージ計算 — 単体テスト
 *
 * 実装先: frontend/src/game/systems/BattleSystem.ts
 * 型定義: frontend/src/game/types/Battle.ts
 *
 * ⚠️ このテストファイルは RED 状態が正しい（実装未存在）
 *
 * AC 値の根拠:
 *   ANALYSIS-BATTLE-damage-calculation.md を参照。
 *   SPEC-BATTLE-001 の AC-1(11), AC-2(16), AC-3(22) は誤り。
 *   正しい値は pokered コードからの再計算値 AC-1(6), AC-2(9), AC-3(12)。
 */

import { describe, test, expect } from 'vitest';
import { calculateDamage } from '@/game/systems/BattleSystem';
import type { DamageInput } from '@/game/types/Battle';

describe('SPEC-BATTLE-001: ダメージ計算', () => {
  // AC-1: 基本ダメージ計算（乱数固定、補正なし）
  // 仕様書は 11 と記載しているが pokered 再計算により正しい値は 6
  // 参照: legacy/analysis/ANALYSIS-BATTLE-damage-calculation.md
  test('AC-1: Lv5/Power40/Atk52/Def35/noSTAB/Eff1.0/Rand1.0 → 6', () => {
    const input: DamageInput = {
      level: 5,
      power: 40,
      attack: 52,
      defense: 35,
      stab: false,
      effectiveness: 1.0,
      randomFactor: 1.0,
    };
    // 計算: floor(2*5/5)+2=4 → floor(4*40*52/35)=237 → floor(237/50)+2=6 → 6
    expect(calculateDamage(input)).toBe(6);
  });

  // AC-2: STAB 適用時に 1.5 倍（端数切捨て）
  // 仕様書は 16 と記載しているが正しくは floor(6 * 3/2) = 9
  test('AC-2: STAB=true → floor(6 * 3/2) = 9', () => {
    const input: DamageInput = {
      level: 5,
      power: 40,
      attack: 52,
      defense: 35,
      stab: true,
      effectiveness: 1.0,
      randomFactor: 1.0,
    };
    // base=6 → STAB: floor(6*3/2)=9
    expect(calculateDamage(input)).toBe(9);
  });

  // AC-3: こうかばつぐん（×2.0）
  // 仕様書は 22 と記載しているが正しくは floor(6 * 2.0) = 12
  test('AC-3: Eff=2.0（こうかばつぐん）→ 12', () => {
    const input: DamageInput = {
      level: 5,
      power: 40,
      attack: 52,
      defense: 35,
      stab: false,
      effectiveness: 2.0,
      randomFactor: 1.0,
    };
    // base=6 → Eff×2.0: floor(6*2.0)=12
    expect(calculateDamage(input)).toBe(12);
  });

  // AC-4: こうかがないようだ（×0.0）→ 0（最低保証は適用しない）
  test('AC-4: Eff=0.0（こうかがないようだ）→ 0', () => {
    const input: DamageInput = {
      level: 5,
      power: 40,
      attack: 52,
      defense: 35,
      stab: false,
      effectiveness: 0.0,
      randomFactor: 1.0,
    };
    expect(calculateDamage(input)).toBe(0);
  });

  // AC-5: 極端に低いダメージ → 最低保証 1
  test('AC-5: Lv1/Power10/Atk5/Def200/Eff0.5/Rand0.85 → 1（最低保証）', () => {
    const input: DamageInput = {
      level: 1,
      power: 10,
      attack: 5,
      defense: 200,
      stab: false,
      effectiveness: 0.5,
      randomFactor: 0.85,
    };
    // 計算: floor(2/5)+2=2 → floor(2*10*5/200)=0 → floor(0/50)+2=2
    // Eff×0.5: floor(2*0.5)=1 → Rand: floor(1*0.85)=0 → min=1
    expect(calculateDamage(input)).toBe(1);
  });

  // AC-6: 変化技（Power=0）→ 0（最低保証は適用しない）
  test('AC-6: Power=0（変化技）→ 0', () => {
    const input: DamageInput = {
      level: 50,
      power: 0,
      attack: 100,
      defense: 100,
      stab: false,
      effectiveness: 1.0,
    };
    expect(calculateDamage(input)).toBe(0);
  });

  // AC-7: 最大値でオーバーフローしないこと（MAX_NEUTRAL_DAMAGE=999 でキャップ）
  test('AC-7: Lv100/Power250/Atk999/Def1 → 999（キャップ）', () => {
    const input: DamageInput = {
      level: 100,
      power: 250,
      attack: 999,
      defense: 1,
      stab: false,
      effectiveness: 1.0,
      randomFactor: 1.0,
    };
    const result = calculateDamage(input);
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThanOrEqual(999);
    expect(Number.isInteger(result)).toBe(true);
  });

  // AC-8: randomFactor 省略時に乱数が適切な分散を持つ（統計テストで詳細検証）
  test('AC-8: randomFactor省略時、10000回試行でダメージが範囲 [85%..100%] に収まる', () => {
    const input: DamageInput = {
      level: 50,
      power: 80,
      attack: 100,
      defense: 100,
      stab: false,
      effectiveness: 1.0,
    };
    // 乱数なし基準値（randomFactor=1.0）
    const maxDamage = calculateDamage({ ...input, randomFactor: 1.0 });
    const minExpected = Math.floor(maxDamage * 217 / 255);

    const samples = Array.from({ length: 10000 }, () => calculateDamage(input));
    const allInRange = samples.every(d => d >= minExpected && d <= maxDamage);
    expect(allInRange).toBe(true);

    // 最大値と最小値の両方が出現すること（乱数が正しく機能していること）
    expect(Math.max(...samples)).toBe(maxDamage);
    expect(Math.min(...samples)).toBeLessThanOrEqual(minExpected + 1);
  });

  // エッジケース: STAB + こうかばつぐん の組み合わせ
  test('EDGE: STAB=true + Eff=2.0 → floor(floor(6*3/2)*2.0) = 18', () => {
    const input: DamageInput = {
      level: 5,
      power: 40,
      attack: 52,
      defense: 35,
      stab: true,
      effectiveness: 2.0,
      randomFactor: 1.0,
    };
    // base=6 → STAB: floor(6*3/2)=9 → Eff×2: 18
    expect(calculateDamage(input)).toBe(18);
  });

  // エッジケース: 急所ヒット（レベル2倍）
  test('EDGE: isCritical=true → level が2倍で計算される', () => {
    const base: DamageInput = {
      level: 5,
      power: 40,
      attack: 52,
      defense: 35,
      stab: false,
      effectiveness: 1.0,
      randomFactor: 1.0,
    };
    const normal = calculateDamage(base);
    const critical = calculateDamage({ ...base, isCritical: true });
    // Lv10相当で計算: floor(2*10/5)+2=6 → floor(6*40*52/35)=356 → floor(356/50)+2=9
    expect(critical).toBeGreaterThan(normal);
    expect(critical).toBe(9);
  });
});
