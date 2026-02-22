/**
 * SPEC-FIELD-002: マップ遷移 — 単体テスト
 *
 * 実装先: frontend/src/game/systems/MapSystem.ts
 * pokered 出典: data/maps/headers/*.asm, macros/scripts/maps.asm
 */

import { describe, test, expect } from 'vitest';
import { checkEdgeTransition, checkWarpTransition } from '@/game/systems/MapSystem';
import type { MapDefinition } from '@/game/systems/MapSystem';

// テスト用マップ定義
const PALLET_TOWN: MapDefinition = {
  mapId: 0x00,
  name: 'マサラタウン',
  width: 10,
  height: 9,
  connections: [
    { direction: 'north', targetMapId: 0x0C, tileOffset: 0 }, // Route 1
    { direction: 'south', targetMapId: 0x15, tileOffset: 0 }, // Route 21
  ],
  warps: [
    { x: 5, y: 5, destinationMapId: 0x27, destinationWarpId: 0 }, // RED's House 1F
    { x: 13, y: 5, destinationMapId: 0x28, destinationWarpId: 0 }, // BLUE's House
  ],
};

const VIRIDIAN_CITY: MapDefinition = {
  mapId: 0x01,
  name: 'トキワシティ',
  width: 20,
  height: 18,
  connections: [
    { direction: 'north', targetMapId: 0x02, tileOffset: 5 }, // Route 2
    { direction: 'south', targetMapId: 0x0C, tileOffset: 5 }, // Route 1
    { direction: 'west', targetMapId: 0x16, tileOffset: 4 },  // Route 22
  ],
  warps: [],
};

describe('SPEC-FIELD-002: マップ遷移', () => {
  // AC-1: マサラタウン北端 (y=-1) → Route 1 (north connection)
  test('AC-1: 北端を越えると北の接続マップへ遷移', () => {
    const result = checkEdgeTransition(5, -1, PALLET_TOWN);
    expect(result).not.toBeNull();
    expect(result!.targetMapId).toBe(0x0C); // Route 1
  });

  // 南端 → Route 21
  test('南端を越えると南の接続マップへ遷移', () => {
    const result = checkEdgeTransition(5, PALLET_TOWN.height, PALLET_TOWN);
    expect(result).not.toBeNull();
    expect(result!.targetMapId).toBe(0x15);
  });

  // AC-5: 接続のない方向では遷移しない
  test('AC-5: 接続のない東端では遷移なし', () => {
    const result = checkEdgeTransition(PALLET_TOWN.width, 4, PALLET_TOWN);
    expect(result).toBeNull();
  });

  test('AC-5: 接続のない西端では遷移なし', () => {
    const result = checkEdgeTransition(-1, 4, PALLET_TOWN);
    expect(result).toBeNull();
  });

  // 東・西接続があるトキワシティ
  test('トキワシティ: 西端 → Route 22', () => {
    const result = checkEdgeTransition(-1, 9, VIRIDIAN_CITY);
    expect(result).not.toBeNull();
    expect(result!.targetMapId).toBe(0x16);
  });

  // ワープ遷移
  test('ワープタイルに乗ると遷移先を返す', () => {
    const result = checkWarpTransition(5, 5, PALLET_TOWN);
    expect(result).not.toBeNull();
    expect(result!.mapId).toBe(0x27);
    expect(result!.warpId).toBe(0);
  });

  // AC-6: destinationWarpId は 0-based
  test('AC-6: destinationWarpId は 0-based', () => {
    const map: MapDefinition = {
      ...PALLET_TOWN,
      warps: [{ x: 3, y: 3, destinationMapId: 0x30, destinationWarpId: 1 }], // 0-based: 2nd warp
    };
    const result = checkWarpTransition(3, 3, map);
    expect(result!.warpId).toBe(1); // 0-based で 1
  });

  // ワープタイルでない座標では null
  test('ワープでない座標では null', () => {
    const result = checkWarpTransition(0, 0, PALLET_TOWN);
    expect(result).toBeNull();
  });

  // マップ内の座標（端でも中でもない）では遷移なし
  test('マップ内座標では遷移なし', () => {
    const result = checkEdgeTransition(5, 4, PALLET_TOWN);
    expect(result).toBeNull();
  });
});
