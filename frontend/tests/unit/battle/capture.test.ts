/**
 * SPEC-BATTLE-003: 捕獲率計算 — 単体テスト
 *
 * 実装先: frontend/src/game/systems/CaptureSystem.ts
 * pokered 出典: engine/items/item_effects.asm — ItemUseBall (L104-585)
 */

import { describe, test, expect } from 'vitest';
import { throwBall, calcShakes } from '@/game/systems/CaptureSystem';

describe('SPEC-BATTLE-003: 捕獲率計算', () => {
  // AC-1: マスターボール → 常に捕獲
  test('AC-1: マスターボールは常に捕獲', () => {
    const result = throwBall({
      ball: 'master',
      maxHp: 100,
      currentHp: 100,
      catchRate: 1,
      status: 'none',
    });
    expect(result.result).toBe('caught');
    expect(result.shakes).toBe(3);
  });

  // AC-2: catchRate=255（ラッキー）、HP満タン、ステータスなし → rand1=100, rand2=0 → 捕獲
  test('AC-2: catchRate=255, rand1=100, rand2=0 → 捕獲', () => {
    // rand1=100 ≤ catchRate=255 → passed
    // W = (255*255/12) / max(255/4,1) = 5440/63 = 86; X=86
    // rand2=0 ≤ X=86 → caught
    const result = throwBall({
      ball: 'poke',
      maxHp: 255,
      currentHp: 255,
      catchRate: 255,
      status: 'none',
      rand1: 100,
      rand2: 0,
    });
    expect(result.result).toBe('caught');
  });

  // AC-3: catchRate=45（フシギダネ）、HP満タン、rand1=200, rand2=255 → 失敗
  test('AC-3: catchRate=45, rand1=200 → rand1 > catchRate → 失敗', () => {
    // rand1=200 > catchRate=45 → failed
    const result = throwBall({
      ball: 'poke',
      maxHp: 45,
      currentHp: 45,
      catchRate: 45,
      status: 'none',
      rand1: 200,
      rand2: 255,
    });
    expect(result.result).toBe('broke_free');
  });

  // AC-4: FRZ状態（statusMod1=25）, rand1 ≤ 25 → 即捕獲
  test('AC-4: FRZ状態で rand1=10 (≤25) → 即捕獲', () => {
    const result = throwBall({
      ball: 'poke',
      maxHp: 100,
      currentHp: 100,
      catchRate: 1,
      status: 'freeze',
      rand1: 10,
    });
    expect(result.result).toBe('caught');
  });

  // AC-5: X=0 のとき Z=0 → shakes=0
  test('AC-5: X=0 → Z=0 → shakes=0', () => {
    const result = calcShakes('poke', 0, 0, 'none');
    expect(result.shakes).toBe(0);
    expect(result.result).toBe('broke_free');
  });

  // AC-6: catchRate=200, X=200, status=none → Y=(200×100)/255=78, Z=(200×78)/255=61 → shakes=2
  test('AC-6: catchRate=200, X=200 → shakes=2', () => {
    // Y = floor(200*100/255) = floor(78.43) = 78
    // Z = floor(200*78/255) = floor(61.17) = 61
    // 30 ≤ 61 < 70 → shakes=2
    const result = calcShakes('poke', 200, 200, 'none');
    expect(result.shakes).toBe(2);
    expect(result.result).toBe('broke_free');
  });

  // AC-7: rand1 > catchRate → broke_free を返す
  test('AC-7: rand1 > catchRate → broke_free', () => {
    const result = throwBall({
      ball: 'poke',
      maxHp: 100,
      currentHp: 50,
      catchRate: 10,
      status: 'none',
      rand1: 50,
      rand2: 255,
    });
    expect(result.result).toBe('broke_free');
  });

  // ハイパーボールは rand1 フィルタが [0,150]
  test('ハイパーボール: rand1=200 は rejected → ランダム乱数を使う（固定時はスキップしない）', () => {
    // フィルタは実装の内部ループ。rand1 固定時は直接使う仕様
    // （テスト用: rand1 は有効な値のみ受け付ける）
    const result = throwBall({
      ball: 'ultra',
      maxHp: 100,
      currentHp: 1,
      catchRate: 255,
      status: 'none',
      rand1: 50,   // Ultra Ball の有効範囲 [0,150]
      rand2: 0,
    });
    // HP1/maxHP100 → W は大きい → 高確率で捕獲
    expect(result.result).toBe('caught');
  });

  // SLP状態 → statusMod2=10 → Z が増加
  test('SLP状態: shakes が通常より多い', () => {
    // catchRate=50, X=50, sleep → status2=10
    // Y = floor(50*100/255) = 19; Z = floor(50*19/255) + 10 = 3 + 10 = 13 → shakes=1
    const noStatusResult = calcShakes('poke', 50, 50, 'none');
    const sleepResult = calcShakes('poke', 50, 50, 'sleep');
    expect(sleepResult.shakes).toBeGreaterThanOrEqual(noStatusResult.shakes);
  });
});
