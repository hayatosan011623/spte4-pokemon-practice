/**
 * FieldScene — フィールド（オーバーワールド）
 *
 * @spec SPEC-FIELD-001, SPEC-FIELD-002
 */

import Phaser from 'phaser';
import mapsDataJson from '@/game/data/maps.json';
import { checkEdgeTransition, checkWarpTransition } from '@/game/systems/MapSystem';
import type { MapDefinition } from '@/game/systems/MapSystem';
import { tryEncounter } from '@/game/systems/EncounterSystem';
import { saveGame } from '@/game/utils/SaveManager';
import { makeWildMon, makeBrockTeam } from '@/game/utils/PokemonFactory';
import type { GameState } from '@/game/types/GameState';
import type { MapData } from '@/game/types/MapData';

// ──────────────────────────────────────────────
// 定数
// ──────────────────────────────────────────────
const TILE_SIZE = 32;
const MOVE_INTERVAL = 150; // ms per step
const MSG_SHOW_MS = 1200;  // フィールドメッセージ表示時間

const TILE_COLORS: Record<string, number> = {
  '#': 0x3d3d3d, // 壁
  '.': 0x9a7c52, // 通路
  'g': 0x3a8c2f, // 草むら
  'W': 0xffd700, // ワープ（扉）
};

const TYPE_COLORS: Record<string, number> = {
  normal: 0xA8A878, fire: 0xF08030, water: 0x6890F0, electric: 0xF8D030,
  grass: 0x78C850, ice: 0x98D8D8, fighting: 0xC03028, poison: 0xA040A0,
  ground: 0xE0C068, flying: 0xA890F0, psychic: 0xF85888, bug: 0xA8B820,
  rock: 0xB8A038, ghost: 0x705898, dragon: 0x7038F8,
};

// ──────────────────────────────────────────────
// マップデータヘルパー
// ──────────────────────────────────────────────
const ALL_MAPS = (mapsDataJson as { maps: MapData[] }).maps;
const MAP_INDEX = new Map<number, MapData>(ALL_MAPS.map(m => [m.mapId, m]));

function getMap(mapId: number): MapData {
  const m = MAP_INDEX.get(mapId);
  if (!m) throw new Error(`Unknown mapId: ${mapId}`);
  return m;
}

function getTile(map: MapData, x: number, y: number): string {
  if (y < 0 || y >= map.height || x < 0 || x >= map.width) return '.';
  return map.tiles[y][x] ?? '.';
}

// ──────────────────────────────────────────────
// FieldScene
// ──────────────────────────────────────────────
export class FieldScene extends Phaser.Scene {
  private gameState!: GameState;
  private currentMap!: MapData;
  private px = 0; // player tile X
  private py = 0; // player tile Y
  private lastMoveTime = 0;
  private encounterLock = false;

  // Phaser objects
  private tileGfx!: Phaser.GameObjects.Graphics;
  private playerRect!: Phaser.GameObjects.Rectangle;
  private hudMapName!: Phaser.GameObjects.Text;
  private hudHp!: Phaser.GameObjects.Text;
  private statusMsg!: Phaser.GameObjects.Text;
  private statusTimer = 0;

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private enterKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('FieldScene');
  }

  // ── ライフサイクル ──────────────────────────

  init(data: { gameState: GameState }) {
    this.gameState = data.gameState;
    this.px = data.gameState.playerX;
    this.py = data.gameState.playerY;
    this.currentMap = getMap(data.gameState.mapId);
    this.encounterLock = false;
    this.lastMoveTime = 0;
    this.statusTimer = 0;
  }

  create() {
    const mapW = this.currentMap.width * TILE_SIZE;
    const mapH = this.currentMap.height * TILE_SIZE;

    // カメラ範囲を設定
    this.cameras.main.setBounds(0, 0, mapW, mapH);

    // タイルマップ描画
    this.tileGfx = this.add.graphics();
    this.drawTiles();

    // プレイヤー矩形（タイプカラー）
    const playerColor = this.getPlayerColor();
    this.playerRect = this.add.rectangle(
      this.px * TILE_SIZE + TILE_SIZE / 2,
      this.py * TILE_SIZE + TILE_SIZE / 2,
      TILE_SIZE - 4,
      TILE_SIZE - 4,
      playerColor,
    ).setDepth(10);

    // カメラがプレイヤーを追う
    this.cameras.main.startFollow(this.playerRect, true);

    // HUD（スクロールしない）
    this.hudMapName = this.add.text(4, 4, this.currentMap.nameJa, {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    }).setScrollFactor(0).setDepth(100);

    this.hudHp = this.add.text(316, 4, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#88ff88',
      stroke: '#000000', strokeThickness: 2,
    }).setScrollFactor(0).setDepth(100).setOrigin(1, 0);
    this.updateHudHp();

    this.statusMsg = this.add.text(160, 270, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
      backgroundColor: '#000000aa',
      padding: { x: 4, y: 2 },
    }).setScrollFactor(0).setDepth(100).setOrigin(0.5, 1);

    // キー設定
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
  }

  update(time: number, delta: number) {
    // セーブ（Enter）
    if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.gameState.playerX = this.px;
      this.gameState.playerY = this.py;
      this.gameState.mapId = this.currentMap.mapId;
      saveGame(this.gameState);
      this.showStatus('セーブしました！');
    }

    // 移動クールダウン
    if (time - this.lastMoveTime < MOVE_INTERVAL) {
      this.tickStatus(delta);
      return;
    }
    if (this.encounterLock) {
      this.tickStatus(delta);
      return;
    }

    const isUp = this.cursors.up.isDown || this.wasd.W.isDown;
    const isDown = this.cursors.down.isDown || this.wasd.S.isDown;
    const isLeft = this.cursors.left.isDown || this.wasd.A.isDown;
    const isRight = this.cursors.right.isDown || this.wasd.D.isDown;

    if (isUp) this.tryMove(0, -1, time);
    else if (isDown) this.tryMove(0, 1, time);
    else if (isLeft) this.tryMove(-1, 0, time);
    else if (isRight) this.tryMove(1, 0, time);

    this.tickStatus(delta);
  }

  // ── 移動 ───────────────────────────────────

  private tryMove(dx: number, dy: number, time: number) {
    this.lastMoveTime = time;
    const nx = this.px + dx;
    const ny = this.py + dy;

    // ① エッジ遷移チェック
    const edge = checkEdgeTransition(nx, ny, this.currentMap as unknown as MapDefinition);
    if (edge) {
      this.doEdgeTransition(edge.targetMapId, dx, dy);
      return;
    }

    // ② 壁チェック
    const tile = getTile(this.currentMap, nx, ny);
    if (tile === '#') return;

    // ③ 移動確定
    this.px = nx;
    this.py = ny;
    this.playerRect.setPosition(
      nx * TILE_SIZE + TILE_SIZE / 2,
      ny * TILE_SIZE + TILE_SIZE / 2,
    );

    // ④ ワープチェック
    const warp = checkWarpTransition(nx, ny, this.currentMap as unknown as MapDefinition);
    if (warp) {
      if (warp.mapId === -2) {
        // ブロック戦闘トリガー
        if (!this.gameState.brockDefeated) {
          this.startBrockBattle();
        }
      }
      // -1 = no-op (建物内部は未実装)
      return;
    }

    // ⑤ 草むらエンカウント
    if (tile === 'g') {
      this.tryWildEncounter();
    }
  }

  private doEdgeTransition(targetMapId: number, dx: number, dy: number) {
    const targetMap = getMap(targetMapId);

    // 入場位置：北に出た→南端に出現、南に出た→北端に出現
    let spawnX = this.px;
    let spawnY = this.py;
    if (dy < 0) spawnY = targetMap.height - 1; // 北に出た
    else if (dy > 0) spawnY = 0;               // 南に出た
    else if (dx < 0) spawnX = targetMap.width - 1; // 西に出た
    else if (dx > 0) spawnX = 0;                   // 東に出た

    this.currentMap = targetMap;
    this.px = spawnX;
    this.py = spawnY;
    this.gameState.mapId = targetMapId;
    this.gameState.playerX = spawnX;
    this.gameState.playerY = spawnY;

    // カメラ再設定
    this.cameras.main.setBounds(
      0, 0,
      targetMap.width * TILE_SIZE,
      targetMap.height * TILE_SIZE,
    );

    // 再描画
    this.drawTiles();
    this.playerRect.setPosition(
      spawnX * TILE_SIZE + TILE_SIZE / 2,
      spawnY * TILE_SIZE + TILE_SIZE / 2,
    );
    this.hudMapName.setText(targetMap.nameJa);
    this.encounterLock = false;
  }

  // ── エンカウント ────────────────────────────

  private tryWildEncounter() {
    const leader = this.gameState.party[0];
    const result = tryEncounter({
      mapWild: this.currentMap.wildData,
      isWaterTile: false,
      repelActive: false,
      partyLeaderLevel: leader.level,
    });

    if (!result.encountered || !result.slot) return;

    const wildMon = makeWildMon(result.slot.speciesId, result.slot.level);
    this.encounterLock = true;
    this.showStatus(`野生の ${wildMon.nameJa} が　あらわれた！`);

    this.time.delayedCall(800, () => {
      this.gameState.playerX = this.px;
      this.gameState.playerY = this.py;
      this.scene.start('BattleScene', {
        gameState: this.gameState,
        enemies: [wildMon],
        isTrainer: false,
        trainerName: '',
      });
    });
  }

  private startBrockBattle() {
    this.encounterLock = true;
    this.showStatus('ニビジムの　タケシが　しょうぶを　しかけてきた！');

    this.time.delayedCall(800, () => {
      this.gameState.playerX = this.px;
      this.gameState.playerY = this.py;
      this.scene.start('BattleScene', {
        gameState: this.gameState,
        enemies: makeBrockTeam(),
        isTrainer: true,
        trainerName: 'タケシ',
      });
    });
  }

  // ── 描画ヘルパー ───────────────────────────

  private drawTiles() {
    this.tileGfx.clear();
    const map = this.currentMap;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tile = getTile(map, x, y);
        const color = TILE_COLORS[tile] ?? TILE_COLORS['.'];
        this.tileGfx.fillStyle(color);
        this.tileGfx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        // グリッドライン（薄い）
        this.tileGfx.lineStyle(1, 0x000000, 0.2);
        this.tileGfx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  private getPlayerColor(): number {
    const type = this.gameState.party[0]?.types[0];
    return TYPE_COLORS[type ?? 'normal'] ?? 0xA8A878;
  }

  private updateHudHp() {
    const mon = this.gameState.party[0];
    if (!mon) { this.hudHp.setText(''); return; }
    this.hudHp.setText(`${mon.nameJa} HP:${mon.currentHp}/${mon.maxHp}`);
  }

  private showStatus(msg: string) {
    this.statusMsg.setText(msg);
    this.statusTimer = MSG_SHOW_MS;
  }

  private tickStatus(delta: number) {
    if (this.statusTimer > 0) {
      this.statusTimer -= delta;
      if (this.statusTimer <= 0) {
        this.statusMsg.setText('');
        this.statusTimer = 0;
      }
    }
    this.updateHudHp();
  }
}
