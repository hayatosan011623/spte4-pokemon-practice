/**
 * SPEC-BATTLE-001: ダメージ計算 — 統計テスト
 *
 * AC-8: randomFactor を省略した場合、10000回の試行でダメージが適切な分散を持つ
 *
 * 検証内容:
 *   - 全サンプルが [floor(maxDamage * 217/255), maxDamage] の範囲内
 *   - 最大値（乱数=255）が出現する
 *   - 最小値付近（乱数=217）が出現する
 *   - 分布が一様に近い（各値の出現頻度が極端に偏らない）
 *
 * ⚠️ このテストファイルは RED 状態が正しい（実装未存在）
 */

import { describe, test, expect } from 'vitest';
import { calculateDamage } from '@/game/systems/BattleSystem';
import type { DamageInput } from '@/game/types/Battle';

const TRIAL_COUNT = 100_000;

// 基準となる入力（大きめの数値で分散を観察しやすくする）
const BASE_INPUT: DamageInput = {
  level: 50,
  power: 80,
  attack: 100,
  defense: 100,
  stab: false,
  effectiveness: 1.0,
};

describe('SPEC-BATTLE-001 (statistical): 乱数分布テスト', () => {
  // AC-8: 乱数補正の範囲が [217/255, 1.0] に収まること
  test(`AC-8: ${TRIAL_COUNT}回試行で全ダメージが [minRand, maxDamage] 範囲内`, () => {
    const maxDamage = calculateDamage({ ...BASE_INPUT, randomFactor: 1.0 });
    const minExpected = Math.floor(maxDamage * 217 / 255);

    const samples: number[] = [];
    for (let i = 0; i < TRIAL_COUNT; i++) {
      samples.push(calculateDamage(BASE_INPUT));
    }

    // 全サンプルが範囲内
    expect(samples.every(d => d >= minExpected && d <= maxDamage)).toBe(true);
  }, 30_000); // タイムアウト30秒

  // 最大値（乱数=255=1.0）が出現すること
  test(`最大ダメージ（Rand=255/255）が ${TRIAL_COUNT}回中1回以上出現する`, () => {
    const maxDamage = calculateDamage({ ...BASE_INPUT, randomFactor: 1.0 });

    const samples: number[] = [];
    for (let i = 0; i < TRIAL_COUNT; i++) {
      samples.push(calculateDamage(BASE_INPUT));
    }

    expect(samples).toContain(maxDamage);
  }, 30_000);

  // 最小値（乱数=217/255）が出現すること
  test(`最小ダメージ（Rand=217/255）が ${TRIAL_COUNT}回中1回以上出現する`, () => {
    const maxDamage = calculateDamage({ ...BASE_INPUT, randomFactor: 1.0 });
    const minExpected = Math.floor(maxDamage * 217 / 255);

    const samples: number[] = [];
    for (let i = 0; i < TRIAL_COUNT; i++) {
      samples.push(calculateDamage(BASE_INPUT));
    }

    expect(samples).toContain(minExpected);
  }, 30_000);

  // 分布の多様性（単一値に集中していないこと）
  test('ダメージが複数の異なる値を取る（分散がある）', () => {
    const samples = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      samples.add(calculateDamage(BASE_INPUT));
    }
    // 乱数39段階の幅があるので、1000回試行すれば複数の異なる値が出るはず
    expect(samples.size).toBeGreaterThan(5);
  });

  // 乱数の期待値確認（平均が [0.85, 1.0] の中央付近）
  test('平均ダメージが最大値の 90〜97% の範囲内', () => {
    const maxDamage = calculateDamage({ ...BASE_INPUT, randomFactor: 1.0 });
    if (maxDamage <= 1) return; // ダメージが1以下なら乱数スキップ（pokered準拠）

    const samples: number[] = [];
    for (let i = 0; i < TRIAL_COUNT; i++) {
      samples.push(calculateDamage(BASE_INPUT));
    }

    const mean = samples.reduce((a, b) => a + b, 0) / TRIAL_COUNT;
    const meanRatio = mean / maxDamage;

    // 期待値: (217 + 255) / 2 / 255 ≈ 0.925
    expect(meanRatio).toBeGreaterThan(0.90);
    expect(meanRatio).toBeLessThan(0.97);
  }, 60_000);
});
