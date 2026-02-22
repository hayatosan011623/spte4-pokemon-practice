/**
 * BattleScene — バトル画面
 *
 * @spec SPEC-BATTLE-001, SPEC-BATTLE-002, SPEC-BATTLE-004
 */

import Phaser from 'phaser';
import { calculateDamage } from '@/game/systems/BattleSystem';
import { getEffectiveness } from '@/game/systems/TypeChart';
import { gainExperience, levelFromExp } from '@/game/systems/ExperienceSystem';
import { calcHP, calcStat } from '@/game/utils/StatCalc';
import { getSpecies } from '@/game/utils/PokemonFactory';
import type { GameState, BattleMon, BattleMove } from '@/game/types/GameState';
import type { PokemonType } from '@/game/types/Pokemon';

// ──────────────────────────────────────────────
// 定数
// ──────────────────────────────────────────────
const W = 320;
const H = 288;
const FONT_MONO = { fontFamily: 'monospace', fontSize: '9px', color: '#000000' };

// Gen1: Physical types
const PHYSICAL_TYPES = new Set<PokemonType>(['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost']);

function moveCategory(type: PokemonType): 'physical' | 'special' {
  return PHYSICAL_TYPES.has(type) ? 'physical' : 'special';
}

const TYPE_COLORS: Record<string, number> = {
  normal: 0xA8A878, fire: 0xF08030, water: 0x6890F0, electric: 0xF8D030,
  grass: 0x78C850, ice: 0x98D8D8, fighting: 0xC03028, poison: 0xA040A0,
  ground: 0xE0C068, flying: 0xA890F0, psychic: 0xF85888, bug: 0xA8B820,
  rock: 0xB8A038, ghost: 0x705898, dragon: 0x7038F8,
};

// ──────────────────────────────────────────────
// バトルフェーズ
// ──────────────────────────────────────────────
type Phase = 'CHOOSING' | 'SHOWING_MESSAGE' | 'BATTLE_END';

// ──────────────────────────────────────────────
// BattleScene
// ──────────────────────────────────────────────
export class BattleScene extends Phaser.Scene {
  private gameState!: GameState;
  private enemies!: BattleMon[];
  private isTrainer!: boolean;
  private trainerName!: string;

  private enemyIndex = 0;
  private phase: Phase = 'CHOOSING';

  // メッセージキュー
  private msgQueue: string[] = [];
  private afterMsgs: (() => void) | null = null;

  // UI objects
  private bgGfx!: Phaser.GameObjects.Graphics;
  private msgText!: Phaser.GameObjects.Text;
  private advPrompt!: Phaser.GameObjects.Text;
  private moveButtons: Phaser.GameObjects.Rectangle[] = [];
  private moveTexts: Phaser.GameObjects.Text[] = [];
  private playerNameText!: Phaser.GameObjects.Text;
  private playerHpText!: Phaser.GameObjects.Text;
  private playerHpBar!: Phaser.GameObjects.Graphics;
  private enemyNameText!: Phaser.GameObjects.Text;
  private enemyHpText!: Phaser.GameObjects.Text;
  private enemyHpBar!: Phaser.GameObjects.Graphics;
  private playerSprite!: Phaser.GameObjects.Rectangle;
  private enemySprite!: Phaser.GameObjects.Rectangle;

  // キー
  private keyZ!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private numKeys!: Phaser.Input.Keyboard.Key[];

  constructor() {
    super('BattleScene');
  }

  // ── ライフサイクル ──────────────────────────

  init(data: {
    gameState: GameState;
    enemies: BattleMon[];
    isTrainer: boolean;
    trainerName: string;
  }) {
    this.gameState = data.gameState;
    this.enemies = data.enemies.map(e => ({ ...e }));
    this.isTrainer = data.isTrainer;
    this.trainerName = data.trainerName;
    this.enemyIndex = 0;
    this.phase = 'CHOOSING';
    this.msgQueue = [];
    this.afterMsgs = null;
  }

  create() {
    this.drawBg();
    this.createSprites();
    this.createInfoBoxes();
    this.createMsgBox();
    this.createMoveButtons();
    this.setupKeys();
    this.refreshAll();

    // 開幕メッセージ
    if (this.isTrainer) {
      this.queueMsgs(
        [`タケシ が　しょうぶを　しかけてきた！`, `タケシ は　${this.currentEnemy.nameJa} を　つかった！`],
        () => this.startPlayerTurn(),
      );
    } else {
      this.queueMsgs(
        [`野生の　${this.currentEnemy.nameJa} が　あらわれた！`],
        () => this.startPlayerTurn(),
      );
    }
  }

  update() {
    if (this.phase === 'SHOWING_MESSAGE') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keyZ) ||
        Phaser.Input.Keyboard.JustDown(this.keyEnter) ||
        Phaser.Input.Keyboard.JustDown(this.keySpace)
      ) {
        this.advanceMsg();
      }
    } else if (this.phase === 'CHOOSING') {
      this.numKeys.forEach((key, idx) => {
        if (Phaser.Input.Keyboard.JustDown(key)) {
          this.selectMove(idx);
        }
      });
    } else if (this.phase === 'BATTLE_END') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keyZ) ||
        Phaser.Input.Keyboard.JustDown(this.keyEnter) ||
        Phaser.Input.Keyboard.JustDown(this.keySpace)
      ) {
        this.returnToField();
      }
    }
  }

  // ── 状態アクセサ ───────────────────────────

  private get currentEnemy(): BattleMon {
    return this.enemies[this.enemyIndex];
  }

  private get player(): BattleMon {
    return this.gameState.party[0];
  }

  // ── メッセージ表示 ─────────────────────────

  private queueMsgs(msgs: string[], after: () => void) {
    this.msgQueue = [...msgs];
    this.afterMsgs = after;
    this.phase = 'SHOWING_MESSAGE';
    this.showCurrentMsg();
  }

  private showCurrentMsg() {
    if (this.msgQueue.length > 0) {
      this.msgText.setText(this.msgQueue[0]);
      this.advPrompt.setVisible(true);
    }
  }

  private advanceMsg() {
    this.msgQueue.shift();
    if (this.msgQueue.length > 0) {
      this.showCurrentMsg();
    } else {
      this.advPrompt.setVisible(false);
      this.msgText.setText('');
      const cb = this.afterMsgs;
      this.afterMsgs = null;
      cb?.();
    }
  }

  // ── フェーズ管理 ───────────────────────────

  private startPlayerTurn() {
    this.phase = 'CHOOSING';
    this.msgText.setText('どの　わざを　つかう？');
    this.setMoveButtonsVisible(true);
    this.refreshAll();
  }

  private selectMove(idx: number) {
    const player = this.player;
    const move = player.moves[idx];
    if (!move) return;

    this.phase = 'SHOWING_MESSAGE';
    this.setMoveButtonsVisible(false);

    const msgs: string[] = [];
    msgs.push(`${player.nameJa} の　${move.nameJa}！`);

    let enemyFainted = false;
    if (move.power > 0) {
      const dmg = this.calcDamage(player, this.currentEnemy, move);
      this.currentEnemy.currentHp = Math.max(0, this.currentEnemy.currentHp - dmg);
      msgs.push(`${this.currentEnemy.nameJa} に　${dmg} の　ダメージ！`);
      this.addEffectMsg(player, move, msgs);
      if (this.currentEnemy.currentHp <= 0) {
        msgs.push(`${this.currentEnemy.nameJa} は　たおれた！`);
        enemyFainted = true;
      }
    } else {
      msgs.push(`しかし　なにも　おきなかった…`);
    }

    if (enemyFainted) {
      this.queueMsgs(msgs, () => this.handleEnemyFaint());
    } else {
      this.queueMsgs(msgs, () => this.executeEnemyTurn());
    }
  }

  private executeEnemyTurn() {
    const enemy = this.currentEnemy;
    const player = this.player;

    // 攻撃できる技を選択（power>0 優先）
    const damageMoves = enemy.moves.filter(m => m.power > 0);
    const move = damageMoves.length > 0
      ? damageMoves[Math.floor(Math.random() * damageMoves.length)]
      : enemy.moves[0];

    const msgs: string[] = [`${enemy.nameJa} の　${move.nameJa}！`];

    let playerFainted = false;
    if (move && move.power > 0) {
      const dmg = this.calcDamage(enemy, player, move);
      player.currentHp = Math.max(0, player.currentHp - dmg);
      msgs.push(`${player.nameJa} に　${dmg} の　ダメージ！`);
      this.addEffectMsg(enemy, move, msgs);
      if (player.currentHp <= 0) {
        msgs.push(`${player.nameJa} は　たおれた！`);
        playerFainted = true;
      }
    }

    if (playerFainted) {
      this.queueMsgs(msgs, () => this.handlePlayerFaint());
    } else {
      this.queueMsgs(msgs, () => {
        this.refreshAll();
        this.startPlayerTurn();
      });
    }
  }

  private handleEnemyFaint() {
    const defeated = this.currentEnemy;
    const expMsgs = this.applyExp(defeated);

    this.enemyIndex++;
    if (this.enemyIndex < this.enemies.length) {
      // 次のポケモンへ
      const next = this.currentEnemy;
      this.queueMsgs(
        [...expMsgs, `タケシ は　${next.nameJa} を　つかった！`],
        () => {
          this.refreshAll();
          this.startPlayerTurn();
        },
      );
    } else {
      // 全員倒した → 勝利
      const winMsgs = this.isTrainer
        ? [...expMsgs, `${this.trainerName} に　かった！`]
        : expMsgs;
      this.queueMsgs(winMsgs, () => {
        if (this.isTrainer) this.gameState.brockDefeated = true;
        this.phase = 'BATTLE_END';
        this.msgText.setText('Zキー/Enter で フィールドに もどる');
        this.advPrompt.setVisible(false);
      });
    }
  }

  private handlePlayerFaint() {
    // HP を1にリセット（Game Over 簡易処理）
    this.player.currentHp = 1;
    this.queueMsgs(
      [`${this.player.nameJa} は　もどれなくなった！`, 'マサラタウンに もどります…'],
      () => {
        // マサラタウンに戻す
        this.gameState.mapId = 0;
        this.gameState.playerX = 4;
        this.gameState.playerY = 7;
        this.phase = 'BATTLE_END';
        this.msgText.setText('Zキー/Enter で フィールドに もどる');
        this.advPrompt.setVisible(false);
      },
    );
  }

  private returnToField() {
    this.scene.start('FieldScene', { gameState: this.gameState });
  }

  // ── ダメージ計算 ───────────────────────────

  private calcDamage(attacker: BattleMon, defender: BattleMon, move: BattleMove): number {
    const cat = moveCategory(move.type);
    const atk = cat === 'physical' ? attacker.attack : attacker.special;
    const def = cat === 'physical' ? defender.defense : defender.special;
    const stab = attacker.types.includes(move.type);
    const eff = getEffectiveness(move.type, defender.types as PokemonType[]);

    return calculateDamage({
      level: attacker.level,
      power: move.power,
      attack: atk,
      defense: def,
      stab,
      effectiveness: eff,
    });
  }

  private addEffectMsg(attacker: BattleMon, move: BattleMove, msgs: string[]) {
    const eff = getEffectiveness(move.type, this.currentEnemy.types as PokemonType[]);
    if (attacker === this.currentEnemy) return; // 敵の攻撃には付けない
    if (eff >= 2) msgs.push('こうかは　ばつぐんだ！');
    else if (eff > 0 && eff < 1) msgs.push('こうかは　いまひとつのようだ…');
    else if (eff === 0) msgs.push('こうかは　なかった…');
  }

  // ── 経験値 ────────────────────────────────

  private applyExp(defeated: BattleMon): string[] {
    const player = this.player;
    const exp = gainExperience({
      baseExp: defeated.baseExp,
      enemyLevel: defeated.level,
      isTrainerBattle: this.isTrainer,
      isTradedMon: false,
    });
    player.currentExp += exp;

    const msgs = [`${player.nameJa} は　${exp} の　けいけんちを　もらった！`];

    // レベルアップ確認
    const newLevel = levelFromExp(player.currentExp, player.growthRate);
    if (newLevel > player.level) {
      player.level = newLevel;
      this.recalcStats(player, newLevel);
      msgs.push(`${player.nameJa} は　レベル ${newLevel} に　あがった！`);
    }

    return msgs;
  }

  private recalcStats(mon: BattleMon, newLevel: number) {
    const s = getSpecies(mon.speciesId);
    const bs = s.baseStats;
    const dv = 9;
    const oldHp = mon.maxHp;
    mon.maxHp = calcHP(bs.hp, dv, newLevel);
    mon.currentHp = Math.min(mon.currentHp + (mon.maxHp - oldHp), mon.maxHp);
    mon.attack = calcStat(bs.attack, dv, newLevel);
    mon.defense = calcStat(bs.defense, dv, newLevel);
    mon.speed = calcStat(bs.speed, dv, newLevel);
    mon.special = calcStat(bs.special, dv, newLevel);
  }

  // ── UI描画 ────────────────────────────────

  private drawBg() {
    this.bgGfx = this.add.graphics();
    // 上半分（空）
    this.bgGfx.fillStyle(0x87ceeb);
    this.bgGfx.fillRect(0, 0, W, H / 2);
    // 下半分（草地）
    this.bgGfx.fillStyle(0x5aaa4a);
    this.bgGfx.fillRect(0, H / 2, W, H / 2);
    // バトルステージ台
    this.bgGfx.fillStyle(0x8b7355);
    this.bgGfx.fillEllipse(W * 0.25, H * 0.62, 100, 24);
    this.bgGfx.fillEllipse(W * 0.75, H * 0.38, 100, 24);
  }

  private createSprites() {
    // 敵スプライト（右上）
    const eColor = TYPE_COLORS[this.currentEnemy.types[0]] ?? 0xA8A878;
    this.enemySprite = this.add.rectangle(W * 0.72, H * 0.26, 56, 56, eColor)
      .setStrokeStyle(2, 0x000000);

    // 自分スプライト（左下）
    const pColor = TYPE_COLORS[this.player.types[0]] ?? 0xA8A878;
    this.playerSprite = this.add.rectangle(W * 0.28, H * 0.52, 48, 48, pColor)
      .setStrokeStyle(2, 0x000000);
  }

  private createInfoBoxes() {
    // 共通スタイル
    const gfx = this.add.graphics();

    // 敵ステータスボックス（左寄り）
    gfx.fillStyle(0xf8f8f0);
    gfx.strokeRect(4, 8, 148, 52);
    gfx.fillRect(4, 8, 148, 52);
    gfx.lineStyle(2, 0x000000);
    gfx.strokeRect(4, 8, 148, 52);

    this.enemyNameText = this.add.text(10, 12, '', { ...FONT_MONO, fontSize: '10px' });
    this.enemyHpText = this.add.text(10, 36, '', { ...FONT_MONO });
    this.enemyHpBar = this.add.graphics();

    // 自分ステータスボックス（右寄り）
    gfx.fillStyle(0xf8f8f0);
    gfx.fillRect(168, 88, 148, 56);
    gfx.lineStyle(2, 0x000000);
    gfx.strokeRect(168, 88, 148, 56);

    this.playerNameText = this.add.text(174, 92, '', { ...FONT_MONO, fontSize: '10px' });
    this.playerHpText = this.add.text(174, 116, '', { ...FONT_MONO });
    this.playerHpBar = this.add.graphics();
  }

  private createMsgBox() {
    // メッセージボックス背景
    const gfx = this.add.graphics();
    gfx.fillStyle(0xf8f8f0);
    gfx.fillRect(0, H * 0.5, W, H * 0.5);
    gfx.lineStyle(2, 0x000000);
    gfx.strokeRect(0, H * 0.5, W, H * 0.5);
    // 上仕切り
    gfx.lineStyle(3, 0x333333);
    gfx.lineBetween(0, H * 0.5, W, H * 0.5);

    this.msgText = this.add.text(8, H * 0.5 + 8, '', {
      ...FONT_MONO, color: '#111111', wordWrap: { width: W - 16 },
    });

    this.advPrompt = this.add.text(W - 12, H - 8, '▼', {
      ...FONT_MONO, color: '#333333',
    }).setOrigin(1, 1).setVisible(false);
  }

  private createMoveButtons() {
    this.moveButtons = [];
    this.moveTexts = [];
    const bw = 152, bh = 26;
    const originX = 4, originY = Math.floor(H * 0.5) + 42;

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = originX + col * (bw + 4);
      const by = originY + row * (bh + 4);

      const btn = this.add.rectangle(bx + bw / 2, by + bh / 2, bw, bh, 0xe0e0e0)
        .setStrokeStyle(1, 0x888888)
        .setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => this.selectMove(i));
      btn.on('pointerover', () => btn.setFillStyle(0xffd700));
      btn.on('pointerout', () => btn.setFillStyle(0xe0e0e0));

      const label = this.add.text(bx + 6, by + 6, '', {
        ...FONT_MONO, fontSize: '9px', color: '#111111',
      });

      this.moveButtons.push(btn);
      this.moveTexts.push(label);
    }
    this.setMoveButtonsVisible(false);
  }

  private setupKeys() {
    const kb = this.input.keyboard!;
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyEnter = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.numKeys = [
      kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
    ];
  }

  // ── UI 更新 ───────────────────────────────

  private refreshAll() {
    this.refreshEnemyInfo();
    this.refreshPlayerInfo();
    this.refreshMoveButtons();
  }

  private refreshEnemyInfo() {
    const e = this.currentEnemy;
    this.enemyNameText.setText(`${e.nameJa}   Lv.${e.level}`);
    this.enemyHpText.setText(`HP ${e.currentHp}/${e.maxHp}`);
    this.drawHpBar(this.enemyHpBar, 10, 48, 130, e.currentHp, e.maxHp);
    const eColor = TYPE_COLORS[e.types[0]] ?? 0xA8A878;
    this.enemySprite.setFillStyle(eColor);
  }

  private refreshPlayerInfo() {
    const p = this.player;
    this.playerNameText.setText(`${p.nameJa}   Lv.${p.level}`);
    this.playerHpText.setText(`HP ${p.currentHp}/${p.maxHp}`);
    this.drawHpBar(this.playerHpBar, 174, 130, 130, p.currentHp, p.maxHp);
  }

  private drawHpBar(gfx: Phaser.GameObjects.Graphics, x: number, y: number, w: number, cur: number, max: number) {
    gfx.clear();
    const ratio = max > 0 ? cur / max : 0;
    const barW = Math.floor(w * ratio);
    // 背景
    gfx.fillStyle(0xcccccc);
    gfx.fillRect(x, y, w, 6);
    // 前景
    const color = ratio > 0.5 ? 0x00cc00 : ratio > 0.2 ? 0xffcc00 : 0xff4444;
    gfx.fillStyle(color);
    gfx.fillRect(x, y, barW, 6);
    // 枠
    gfx.lineStyle(1, 0x333333);
    gfx.strokeRect(x, y, w, 6);
  }

  private refreshMoveButtons() {
    const moves = this.player.moves;
    this.moveButtons.forEach((btn, i) => {
      const move = moves[i];
      this.moveTexts[i].setText(
        move ? `${i + 1} ${move.nameJa}\n  PP ${move.currentPp}/${move.pp}` : '',
      );
    });
  }

  private setMoveButtonsVisible(visible: boolean) {
    this.moveButtons.forEach(b => b.setVisible(visible));
    this.moveTexts.forEach(t => t.setVisible(visible));
  }
}
