/**
 * マップデータ型定義
 * @spec SPEC-FIELD-001, SPEC-FIELD-002
 */

import type { MapWildData } from '@/game/systems/EncounterSystem';

export interface MapData {
  mapId: number;
  name: string;
  nameJa: string;
  width: number;
  height: number;
  /** 各行の文字列。'.'/地形'g'/'#'(壁)/'W'(ワープ)  */
  tiles: string[];
  connections: Array<{
    direction: 'north' | 'south' | 'east' | 'west';
    targetMapId: number;
    tileOffset: number;
  }>;
  /** destinationMapId=-2: ブロック戦闘, -1: no-op */
  warps: Array<{
    x: number;
    y: number;
    destinationMapId: number;
    destinationWarpId: number;
  }>;
  wildData: MapWildData;
}
