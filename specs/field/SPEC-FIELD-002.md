# SPEC-FIELD-002: マップ遷移

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-FIELD-002 |
| ステータス | APPROVED |
| 作成日 | 2026-02-22 |
| Phase | 0 |
| 優先度 | MUST |

## 1. 概要

マップ間の遷移（ドア進入、ワープポイント、マップ端の接続）のロジックを定義する。
MVPスコープ：マサラタウン → 1番道路 → トキワシティ → トキワの森 → ニビシティ。

## 2. pokered 出典

| 項目 | 値 |
|------|-----|
| ファイル | `data/maps/headers/*.asm` |
| マクロ | `macros/scripts/maps.asm` — `map_header`, `connection`, `warp_event`, `object_event` |
| 補助 | `constants/map_constants.asm` — マップID・サイズ定数 |

### 原文抜粋（PalletTown.asm）

```asm
map_header PalletTown, PALLET_TOWN, OVERWORLD, NORTH | SOUTH
connection north, Route1,  ROUTE_1,  0
connection south, Route21, ROUTE_21, 0
end_map_header
```

### 原文抜粋（warp_event マクロ）

```asm
MACRO warp_event
  ; \1=x, \2=y, \3=dest_map, \4=dest_warp_id (1-based → stored as \4-1)
  db \2, \1, \4 - 1, \3
ENDM
```

## 3. 仕様内容

### 3-1. 型定義

```typescript
type MapId = number; // constants/map_constants.asm の値（例: PALLET_TOWN=0x00）

interface MapConnection {
  direction: 'north' | 'south' | 'east' | 'west';
  targetMapId: MapId;
  tileOffset: number;  // スクロール位置合わせ用タイルオフセット
}

interface WarpEvent {
  x: number;             // タイル座標
  y: number;
  destinationMapId: MapId;
  destinationWarpId: number; // 0-based（asm では 1-based で記述し -1 して格納）
}

interface MapDefinition {
  mapId: MapId;
  name: string;          // 表示名（例: "マサラタウン"）
  width: number;         // タイル幅
  height: number;        // タイル高さ
  connections: MapConnection[];
  warps: WarpEvent[];
}
```

### 3-2. MVPスコープ マップ定義

| マップ | ID | 幅 | 高さ | 接続 |
|--------|----|----|------|------|
| マサラタウン (Pallet Town) | 0x00 | 10 | 9 | 北→1番道路, 南→21番道路 |
| トキワシティ (Viridian City) | 0x01 | 20 | 18 | 北→2番道路, 南→1番道路, 西→22番道路 |
| ニビシティ (Pewter City) | 0x02 | 20 | 18 | 南→2番道路, 東→3番道路 |
| 1番道路 (Route 1) | 0x0C | 10 | 18 | 北→トキワシティ, 南→マサラタウン |
| トキワの森 (Viridian Forest) | 0x33 | 17 | 24 | 接続なし（入口/出口はワープ） |

### 3-3. マップ遷移の種類

#### (a) エッジ接続（connection）

プレイヤーがマップ端を踏み越えると隣接マップへ自動遷移。

```typescript
function checkEdgeTransition(
  playerX: number, playerY: number,
  currentMap: MapDefinition
): MapId | null {
  if (playerY < 0 && currentMap.connections.some(c => c.direction === 'north')) {
    return currentMap.connections.find(c => c.direction === 'north')!.targetMapId;
  }
  if (playerY >= currentMap.height && currentMap.connections.some(c => c.direction === 'south')) {
    return currentMap.connections.find(c => c.direction === 'south')!.targetMapId;
  }
  // east / west も同様
  return null;
}
```

#### (b) ワープ遷移（warp_event）

プレイヤーがワープタイルに乗ると指定マップの指定ワープIDへ飛ぶ。

```typescript
function checkWarpTransition(
  playerX: number, playerY: number,
  currentMap: MapDefinition
): { mapId: MapId; warpId: number } | null {
  const warp = currentMap.warps.find(w => w.x === playerX && w.y === playerY);
  if (!warp) return null;
  return { mapId: warp.destinationMapId, warpId: warp.destinationWarpId };
}
```

### 3-4. MVPスコープの主要ワープ

| 元マップ | 座標 (x, y) | 遷移先 | 備考 |
|---------|-------------|-------|------|
| 1番道路→トキワの森入口 | (接続タイル) | トキワの森 | トキワの森南入口 |
| トキワの森→ニビシティ | (接続タイル) | ニビシティ | 北出口 |

### 3-5. 遷移後の初期位置

ワープ遷移後、プレイヤーは遷移先マップの対応する `WarpEvent` の座標に配置される。
エッジ接続の場合、対応するオフセット（`tileOffset`）を加えた位置に配置される。

## 4. 受入基準

- **AC-1**: マサラタウン北端を越えると 1番道路の南端に遷移する
- **AC-2**: 1番道路北端を越えるとトキワシティの南端に遷移する
- **AC-3**: トキワの森のワープタイルを踏むとニビシティへ遷移する
- **AC-4**: 建物ドアのワープタイルを踏むと内部マップへ遷移し、出口から外に出られる
- **AC-5**: connection を持たないマップ端（海など）では遷移が発生しない
- **AC-6**: WarpEvent の destinationWarpId は 0-based で格納（asm の 1-based から -1）

## 5. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/field/map-transition.test.ts` | AC-1〜AC-6 の個別検証 |
| E2E | `tests/e2e/field-navigation.spec.ts` | マサラタウン〜ニビシティまでの歩行 |

## 6. 実装先

| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/MapSystem.ts` | checkEdgeTransition(), checkWarpTransition() |
| `frontend/src/game/data/maps.json` | マップ定義データ（MVPスコープ分） |

## 7. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成（data/maps/headers/*.asm, macros/scripts/maps.asm 解析済み） | Claude Code |
