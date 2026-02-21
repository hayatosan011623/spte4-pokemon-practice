/**
 * マップ遷移システム
 *
 * @spec SPEC-FIELD-002
 * @see legacy/pokered/data/maps/headers/ — map_header マクロ
 * @see legacy/pokered/macros/scripts/maps.asm — connection, warp_event マクロ
 */

export type MapId = number;
export type Direction = 'north' | 'south' | 'east' | 'west';

export interface MapConnection {
  direction: Direction;
  targetMapId: MapId;
  tileOffset: number;
}

export interface WarpEvent {
  x: number;
  y: number;
  destinationMapId: MapId;
  /** 0-based（pokered では 1-based で記述し -1 して格納）*/
  destinationWarpId: number;
}

export interface MapDefinition {
  mapId: MapId;
  name: string;
  width: number;
  height: number;
  connections: MapConnection[];
  warps: WarpEvent[];
}

export interface EdgeTransitionResult {
  targetMapId: MapId;
  tileOffset: number;
}

export interface WarpTransitionResult {
  mapId: MapId;
  warpId: number;
}

/**
 * エッジ接続チェック（pokered connection マクロ）
 *
 * @spec SPEC-FIELD-002
 *
 * プレイヤー座標がマップ境界を越えた場合、接続先マップを返す。
 *   north: y < 0
 *   south: y >= height
 *   west:  x < 0
 *   east:  x >= width
 *
 * @returns 接続先情報、または null（接続なし）
 */
export function checkEdgeTransition(
  playerX: number,
  playerY: number,
  currentMap: MapDefinition,
): EdgeTransitionResult | null {
  let direction: Direction | null = null;

  if (playerY < 0) direction = 'north';
  else if (playerY >= currentMap.height) direction = 'south';
  else if (playerX < 0) direction = 'west';
  else if (playerX >= currentMap.width) direction = 'east';

  if (!direction) return null;

  const conn = currentMap.connections.find(c => c.direction === direction);
  if (!conn) return null;

  return { targetMapId: conn.targetMapId, tileOffset: conn.tileOffset };
}

/**
 * ワープ遷移チェック（pokered warp_event マクロ）
 *
 * @spec SPEC-FIELD-002
 *
 * プレイヤー座標が warp_event と一致する場合、遷移先を返す。
 * destinationWarpId は 0-based（asm では 1-based → \4-1 で格納）。
 *
 * @returns 遷移先情報、または null（ワープタイルなし）
 */
export function checkWarpTransition(
  playerX: number,
  playerY: number,
  currentMap: MapDefinition,
): WarpTransitionResult | null {
  const warp = currentMap.warps.find(w => w.x === playerX && w.y === playerY);
  if (!warp) return null;

  return { mapId: warp.destinationMapId, warpId: warp.destinationWarpId };
}
