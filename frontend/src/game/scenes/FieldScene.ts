/**
 * FieldScene — フィールド（オーバーワールド）
 *
 * Phase 2A: ドット絵テクスチャ + スムーズ移動 + フェード遷移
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
const MOVE_DURATION = 120; // tween duration (ms)
const MSG_SHOW_MS = 1200;

// タイル文字 → テクスチャキー
const TILE_TEXTURE: Record<string, string> = {
  '#': 'tile_wall',
  '.': 'tile_path',
  'g': 'tile_grass',
  'W': 'tile_door',
  'w': 'tile_water',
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
  private px = 0;
  private py = 0;
  private isMoving = false;
  private encounterLock = false;

  // Phaser objects
  private tileSprites: Phaser.GameObjects.Image[] = [];
  private playerSprite!: Phaser.GameObjects.Image;
  private playerDir: 'down' | 'up' | 'left' | 'right' = 'down';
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
    this.isMoving = false;
    this.statusTimer = 0;
    this.playerDir = 'down';
  }

  create() {
    const mapW = this.currentMap.width * TILE_SIZE;
    const mapH = this.currentMap.height * TILE_SIZE;

    this.cameras.main.setBounds(0, 0, mapW, mapH);

    // タイルマップ描画（スプライトベース）
    this.drawTiles();

    // プレイヤースプライト
    this.playerSprite = this.add.image(
      this.px * TILE_SIZE + TILE_SIZE / 2,
      this.py * TILE_SIZE + TILE_SIZE / 2,
      'player_down',
    ).setDepth(10);

    // カメラ追従
    this.cameras.main.startFollow(this.playerSprite, true);

    // フェードイン
    this.cameras.main.fadeIn(300, 0, 0, 0);

    // HUD（スクロールしない）
    this.hudMapName = this.add.text(4, 4, this.currentMap.nameJa, {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(100);

    this.hudHp = this.add.text(316, 4, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#88ff88',
      stroke: '#000000', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(100).setOrigin(1, 0);
    this.updateHudHp();

    this.statusMsg = this.add.text(160, 270, '', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3,
      backgroundColor: '#000000cc',
      padding: { x: 6, y: 3 },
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

  update(_time: number, delta: number) {
    // セーブ（Enter）
    if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.gameState.playerX = this.px;
      this.gameState.playerY = this.py;
      this.gameState.mapId = this.currentMap.mapId;
      saveGame(this.gameState);
      this.showStatus('セーブしました！');
    }

    if (this.isMoving || this.encounterLock) {
      this.tickStatus(delta);
      return;
    }

    const isUp = this.cursors.up.isDown || this.wasd.W.isDown;
    const isDown = this.cursors.down.isDown || this.wasd.S.isDown;
    const isLeft = this.cursors.left.isDown || this.wasd.A.isDown;
    const isRight = this.cursors.right.isDown || this.wasd.D.isDown;

    if (isUp) this.tryMove(0, -1, 'up');
    else if (isDown) this.tryMove(0, 1, 'down');
    else if (isLeft) this.tryMove(-1, 0, 'left');
    else if (isRight) this.tryMove(1, 0, 'right');

    this.tickStatus(delta);
  }

  // ── 移動 ───────────────────────────────────

  private tryMove(dx: number, dy: number, dir: 'down' | 'up' | 'left' | 'right') {
    // 方向更新（スプライト変更）
    if (this.playerDir !== dir) {
      this.playerDir = dir;
      this.playerSprite.setTexture(`player_${dir}`);
    }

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

    // ③ スムーズ移動
    this.px = nx;
    this.py = ny;
    this.isMoving = true;

    this.tweens.add({
      targets: this.playerSprite,
      x: nx * TILE_SIZE + TILE_SIZE / 2,
      y: ny * TILE_SIZE + TILE_SIZE / 2,
      duration: MOVE_DURATION,
      ease: 'Linear',
      onComplete: () => {
        this.isMoving = false;
        this.afterStep(tile);
      },
    });
  }

  private afterStep(tile: string) {
    // ④ ワープチェック
    const warp = checkWarpTransition(this.px, this.py, this.currentMap as unknown as MapDefinition);
    if (warp) {
      if (warp.mapId === -2) {
        if (!this.gameState.brockDefeated) {
          this.startBrockBattle();
        }
      }
      return;
    }

    // ⑤ 草むらエンカウント
    if (tile === 'g') {
      this.tryWildEncounter();
    }
  }

  private doEdgeTransition(targetMapId: number, dx: number, dy: number) {
    this.isMoving = true;

    // フェードアウト → マップ切替 → フェードイン
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const targetMap = getMap(targetMapId);

      let spawnX = this.px;
      let spawnY = this.py;
      if (dy < 0) spawnY = targetMap.height - 1;
      else if (dy > 0) spawnY = 0;
      else if (dx < 0) spawnX = targetMap.width - 1;
      else if (dx > 0) spawnX = 0;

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
      this.playerSprite.setPosition(
        spawnX * TILE_SIZE + TILE_SIZE / 2,
        spawnY * TILE_SIZE + TILE_SIZE / 2,
      );
      this.hudMapName.setText(targetMap.nameJa);

      // フェードイン
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.isMoving = false;
      this.encounterLock = false;
    });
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

    this.time.delayedCall(600, () => {
      this.gameState.playerX = this.px;
      this.gameState.playerY = this.py;

      // フェードアウト → バトル
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('BattleScene', {
          gameState: this.gameState,
          enemies: [wildMon],
          isTrainer: false,
          trainerName: '',
        });
      });
    });
  }

  private startBrockBattle() {
    this.encounterLock = true;
    this.showStatus('ニビジムの　タケシが　しょうぶを　しかけてきた！');

    this.time.delayedCall(600, () => {
      this.gameState.playerX = this.px;
      this.gameState.playerY = this.py;

      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('BattleScene', {
          gameState: this.gameState,
          enemies: makeBrockTeam(),
          isTrainer: true,
          trainerName: 'タケシ',
        });
      });
    });
  }

  // ── 描画ヘルパー ───────────────────────────

  private drawTiles() {
    // 既存のタイルスプライトを削除
    this.tileSprites.forEach(s => s.destroy());
    this.tileSprites = [];

    const map = this.currentMap;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tile = getTile(map, x, y);
        const texKey = TILE_TEXTURE[tile] ?? 'tile_path';
        const img = this.add.image(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          texKey,
        ).setDepth(0);
        this.tileSprites.push(img);
      }
    }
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
