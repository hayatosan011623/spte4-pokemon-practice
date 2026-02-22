/**
 * ランタイムドット絵テクスチャ生成
 * 外部画像ファイル不要 — Canvas 2D で 32×32 タイルを生成
 */

import Phaser from 'phaser';

const T = 32; // tile size

// ── public API ───────────────────────────────

export function generateAllTextures(scene: Phaser.Scene): void {
  tex(scene, 'tile_path', drawPath);
  tex(scene, 'tile_grass', drawGrass);
  tex(scene, 'tile_wall', drawWall);
  tex(scene, 'tile_door', drawDoor);
  tex(scene, 'tile_water', drawWater);

  tex(scene, 'player_down', (c) => drawPlayer(c, 'down'));
  tex(scene, 'player_up', (c) => drawPlayer(c, 'up'));
  tex(scene, 'player_left', (c) => drawPlayer(c, 'left'));
  tex(scene, 'player_right', (c) => drawPlayer(c, 'right'));
}

// ── helper ────────────────────────────────────

function tex(scene: Phaser.Scene, key: string, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = T;
  canvas.height = T;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  scene.textures.addCanvas(key, canvas);
}

function fill(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// ── タイルテクスチャ ──────────────────────────

function drawPath(ctx: CanvasRenderingContext2D) {
  // ベース（砂道）
  fill(ctx, '#c8b478', 0, 0, T, T);

  // 砂のテクスチャ
  fill(ctx, '#baa868', 3, 5, 2, 1);
  fill(ctx, '#baa868', 14, 2, 2, 1);
  fill(ctx, '#baa868', 26, 12, 2, 1);
  fill(ctx, '#baa868', 8, 22, 2, 1);
  fill(ctx, '#baa868', 20, 28, 2, 1);
  fill(ctx, '#baa868', 5, 16, 1, 1);
  fill(ctx, '#baa868', 28, 24, 2, 1);

  // 微妙な影（端に）
  fill(ctx, 'rgba(0,0,0,0.06)', 0, T - 1, T, 1);
  fill(ctx, 'rgba(0,0,0,0.04)', T - 1, 0, 1, T);
}

function drawGrass(ctx: CanvasRenderingContext2D) {
  // ベース
  fill(ctx, '#48a838', 0, 0, T, T);

  // 暗い草 V マーク（Gen1 風）
  const vmarks: [number, number][] = [
    [5, 5], [19, 7], [11, 19], [25, 21],
    [3, 14], [17, 3], [27, 13], [9, 27],
  ];
  for (const [mx, my] of vmarks) {
    fill(ctx, '#388828', mx, my, 1, 3);
    fill(ctx, '#388828', mx + 3, my, 1, 3);
    fill(ctx, '#388828', mx + 1, my + 2, 2, 1);
  }

  // 明るいハイライト
  fill(ctx, '#58c848', 14, 10, 2, 1);
  fill(ctx, '#58c848', 6, 24, 2, 1);
  fill(ctx, '#58c848', 22, 16, 2, 1);
  fill(ctx, '#58c848', 28, 4, 2, 1);
}

function drawWall(ctx: CanvasRenderingContext2D) {
  // ベース（暗いグレー）
  fill(ctx, '#585858', 0, 0, T, T);

  // レンガパターン
  // 上段
  fill(ctx, '#6a6a6a', 1, 1, 14, 14);
  fill(ctx, '#6a6a6a', 17, 1, 14, 14);
  // 下段（半レンガオフセット）
  fill(ctx, '#6a6a6a', 0, 17, 7, 14);
  fill(ctx, '#6a6a6a', 9, 17, 14, 14);
  fill(ctx, '#6a6a6a', 25, 17, 7, 14);

  // ハイライト（レンガ上端）
  fill(ctx, '#787878', 2, 2, 12, 1);
  fill(ctx, '#787878', 18, 2, 12, 1);
  fill(ctx, '#787878', 10, 18, 12, 1);
  fill(ctx, '#787878', 1, 18, 5, 1);
  fill(ctx, '#787878', 26, 18, 5, 1);

  // 影（レンガ下端）
  fill(ctx, '#4a4a4a', 2, 14, 12, 1);
  fill(ctx, '#4a4a4a', 18, 14, 12, 1);
  fill(ctx, '#4a4a4a', 10, 30, 12, 1);
}

function drawDoor(ctx: CanvasRenderingContext2D) {
  // フレーム（ダークブラウン）
  fill(ctx, '#705020', 0, 0, T, T);

  // ドアパネル
  fill(ctx, '#c8a040', 4, 2, T - 8, T - 2);

  // ドア装飾ライン
  fill(ctx, '#b89030', 6, 4, T - 12, 1);
  fill(ctx, '#b89030', 6, T - 6, T - 12, 1);
  fill(ctx, '#b89030', 6, 4, 1, T - 10);
  fill(ctx, '#b89030', T - 7, 4, 1, T - 10);

  // ドアノブ
  fill(ctx, '#ffd700', T - 11, 15, 3, 3);
  fill(ctx, '#aa8800', T - 10, 16, 1, 1);
}

function drawWater(ctx: CanvasRenderingContext2D) {
  fill(ctx, '#3890f8', 0, 0, T, T);

  // 波パターン
  fill(ctx, '#58a8ff', 2, 8, 8, 2);
  fill(ctx, '#58a8ff', 14, 4, 6, 2);
  fill(ctx, '#58a8ff', 22, 12, 8, 2);
  fill(ctx, '#58a8ff', 6, 20, 8, 2);
  fill(ctx, '#58a8ff', 18, 26, 10, 2);

  // 暗い波
  fill(ctx, '#2878d8', 4, 14, 6, 1);
  fill(ctx, '#2878d8', 20, 8, 4, 1);
  fill(ctx, '#2878d8', 10, 26, 6, 1);
}

// ── プレイヤースプライト ──────────────────────

function drawPlayer(ctx: CanvasRenderingContext2D, dir: string) {
  ctx.clearRect(0, 0, T, T);
  const cx = T / 2;

  if (dir === 'down') {
    // 赤い帽子
    fill(ctx, '#d83030', cx - 6, 2, 12, 5);
    fill(ctx, '#c02828', cx - 7, 5, 14, 3);
    // つば
    fill(ctx, '#d83030', cx - 8, 7, 16, 2);

    // 顔
    fill(ctx, '#f0c890', cx - 5, 9, 10, 7);
    // 目
    fill(ctx, '#000000', cx - 3, 12, 2, 2);
    fill(ctx, '#000000', cx + 2, 12, 2, 2);

    // 体（青ジャケット）
    fill(ctx, '#3858a8', cx - 6, 16, 12, 7);
    // 袖
    fill(ctx, '#3858a8', cx - 8, 17, 2, 5);
    fill(ctx, '#3858a8', cx + 6, 17, 2, 5);
    // 手
    fill(ctx, '#f0c890', cx - 8, 22, 2, 2);
    fill(ctx, '#f0c890', cx + 6, 22, 2, 2);

    // ズボン
    fill(ctx, '#283878', cx - 4, 23, 3, 5);
    fill(ctx, '#283878', cx + 1, 23, 3, 5);

    // 靴
    fill(ctx, '#704020', cx - 5, 28, 4, 3);
    fill(ctx, '#704020', cx + 1, 28, 4, 3);
  } else if (dir === 'up') {
    // 帽子（後ろ）
    fill(ctx, '#d83030', cx - 6, 2, 12, 7);
    fill(ctx, '#c02828', cx - 5, 3, 10, 5);

    // 後頭部
    fill(ctx, '#804020', cx - 5, 9, 10, 6);

    // 体
    fill(ctx, '#3858a8', cx - 6, 15, 12, 8);
    fill(ctx, '#3858a8', cx - 8, 16, 2, 5);
    fill(ctx, '#3858a8', cx + 6, 16, 2, 5);

    // ズボン
    fill(ctx, '#283878', cx - 4, 23, 3, 5);
    fill(ctx, '#283878', cx + 1, 23, 3, 5);

    // 靴
    fill(ctx, '#704020', cx - 5, 28, 4, 3);
    fill(ctx, '#704020', cx + 1, 28, 4, 3);
  } else if (dir === 'left') {
    // 帽子（横）
    fill(ctx, '#d83030', cx - 8, 2, 12, 5);
    fill(ctx, '#c02828', cx - 9, 5, 14, 3);
    fill(ctx, '#d83030', cx - 10, 7, 12, 2);

    // 顔
    fill(ctx, '#f0c890', cx - 5, 9, 8, 7);
    fill(ctx, '#000000', cx - 3, 12, 2, 2);

    // 体
    fill(ctx, '#3858a8', cx - 6, 16, 10, 7);
    fill(ctx, '#3858a8', cx - 8, 17, 2, 5);
    fill(ctx, '#f0c890', cx - 8, 22, 2, 2);

    // ズボン
    fill(ctx, '#283878', cx - 4, 23, 3, 5);
    fill(ctx, '#283878', cx, 23, 3, 5);

    // 靴
    fill(ctx, '#704020', cx - 5, 28, 4, 3);
    fill(ctx, '#704020', cx, 28, 4, 3);
  } else {
    // right = 左の反転
    ctx.save();
    ctx.translate(T, 0);
    ctx.scale(-1, 1);
    drawPlayer(ctx, 'left');
    ctx.restore();
  }
}
