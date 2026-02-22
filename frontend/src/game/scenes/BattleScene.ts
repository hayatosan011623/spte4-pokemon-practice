/**
 * BattleScene — バトル画面 (Gen1 風 UI)
 *
 * Phase 2A: ドット絵風レイアウト、HPバー、二重枠メッセージボックス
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

// Gen1 風配色
const COL_BG = 0xf8f8f8;     // バトル背景
const COL_GROUND = 0xc8b478;  // 地面
const COL_BOX = 0xf8f0e0;     // ステータスボックス
const COL_BORDER = 0x383838;  // 枠
const COL_MSG_BG = 0xf8f0e0;  // メッセージ背景
const COL_HP_BG = 0x484848;   // HPバー背景
const COL_MOVE_BG = 0xf8f0e0; // 技ボタン背景
const COL_MOVE_HL = 0xf8d860; // 技ホバー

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
  dark: 0x705848, steel: 0xB8B8D0,
};

// テキストスタイル
const FONT_MAIN = { fontFamily: 'monospace', fontSize: '10px', color: '#383838' };
const FONT_SMALL = { fontFamily: 'monospace', fontSize: '9px', color: '#383838' };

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
  private msgText!: Phaser.GameObjects.Text;
  private advPrompt!: Phaser.GameObjects.Text;
  private moveButtons: Phaser.GameObjects.Rectangle[] = [];
  private moveTexts: Phaser.GameObjects.Text[] = [];
  private playerNameText!: Phaser.GameObjects.Text;
  private playerLvText!: Phaser.GameObjects.Text;
  private playerHpText!: Phaser.GameObjects.Text;
  private playerHpBar!: Phaser.GameObjects.Graphics;
  private enemyNameText!: Phaser.GameObjects.Text;
  private enemyLvText!: Phaser.GameObjects.Text;
  private enemyHpBar!: Phaser.GameObjects.Graphics;
  private enemySpriteRect!: Phaser.GameObjects.Rectangle;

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
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.drawBattleBg();
    this.createSprites();
    this.createEnemyInfoBox();
    this.createPlayerInfoBox();
    this.createMsgBox();
    this.createMoveButtons();
    this.setupKeys();
    this.refreshAll();

    // 開幕メッセージ
    if (this.isTrainer) {
      this.queueMsgs(
        [`${this.trainerName} が　しょうぶを　しかけてきた！`, `${this.trainerName} は　${this.currentEnemy.nameJa} を　つかった！`],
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
      const next = this.currentEnemy;
      this.queueMsgs(
        [...expMsgs, `${this.trainerName} は　${next.nameJa} を　つかった！`],
        () => {
          this.refreshAll();
          this.startPlayerTurn();
        },
      );
    } else {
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
    this.player.currentHp = 1;
    this.queueMsgs(
      [`${this.player.nameJa} は　もどれなくなった！`, 'マサラタウンに もどります…'],
      () => {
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
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('FieldScene', { gameState: this.gameState });
    });
  }

  // ── ダメージ計算 ───────────────────────────

  private calcDamage(attacker: BattleMon, defender: BattleMon, move: BattleMove): number {
    const cat = moveCategory(move.type);
    const atk = cat === 'physical' ? attacker.attack : attacker.specialAttack;
    const def = cat === 'physical' ? defender.defense : defender.specialDefense;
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
    if (attacker === this.currentEnemy) return;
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
    const spAtkBase = bs.specialAttack ?? bs.special;
    const spDefBase = bs.specialDefense ?? bs.special;
    mon.specialAttack = calcStat(spAtkBase, dv, newLevel);
    mon.specialDefense = calcStat(spDefBase, dv, newLevel);
  }

  // ── UI描画 ─── Gen1 風レイアウト ───────────

  private drawBattleBg() {
    const gfx = this.add.graphics();

    // 上部: バトルフィールド（白背景）
    gfx.fillStyle(COL_BG);
    gfx.fillRect(0, 0, W, 144);

    // 敵側の地面台座（右上）
    gfx.fillStyle(0xa0a0a0);
    gfx.fillEllipse(W * 0.72, 108, 110, 20);
    gfx.fillStyle(0xb8b8b8);
    gfx.fillEllipse(W * 0.72, 106, 106, 16);

    // 味方側の地面台座（左下）
    gfx.fillStyle(COL_GROUND);
    gfx.fillEllipse(W * 0.25, 140, 120, 22);
    gfx.fillStyle(0xd8c888);
    gfx.fillEllipse(W * 0.25, 138, 116, 18);

    // 仕切りライン
    gfx.lineStyle(3, COL_BORDER);
    gfx.lineBetween(0, 144, W, 144);
  }

  private createSprites() {
    // 敵スプライト（タイプカラー矩形）
    const eColor = TYPE_COLORS[this.currentEnemy.types[0]] ?? 0xA8A878;
    this.enemySpriteRect = this.add.rectangle(W * 0.72, 72, 52, 52, eColor)
      .setStrokeStyle(2, 0x000000);

    // 自分のスプライト（プレイヤードット絵を使用 — 後ろ向き）
    this.add.image(W * 0.25, 108, 'player_up')
      .setScale(2.5)
      .setDepth(5);
  }

  private createEnemyInfoBox() {
    const gfx = this.add.graphics();

    // 外枠（二重線風）
    const bx = 4, by = 6, bw = 152, bh = 42;
    gfx.fillStyle(COL_BOX);
    gfx.fillRect(bx, by, bw, bh);
    gfx.lineStyle(2, COL_BORDER);
    gfx.strokeRect(bx, by, bw, bh);
    gfx.lineStyle(1, COL_BORDER);
    gfx.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);

    this.enemyNameText = this.add.text(bx + 8, by + 6, '', { ...FONT_MAIN });
    this.enemyLvText = this.add.text(bx + bw - 8, by + 6, '', { ...FONT_SMALL }).setOrigin(1, 0);
    this.enemyHpBar = this.add.graphics();
  }

  private createPlayerInfoBox() {
    const gfx = this.add.graphics();

    const bx = 164, by = 90, bw = 152, bh = 50;
    gfx.fillStyle(COL_BOX);
    gfx.fillRect(bx, by, bw, bh);
    gfx.lineStyle(2, COL_BORDER);
    gfx.strokeRect(bx, by, bw, bh);
    gfx.lineStyle(1, COL_BORDER);
    gfx.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);

    this.playerNameText = this.add.text(bx + 8, by + 6, '', { ...FONT_MAIN });
    this.playerLvText = this.add.text(bx + bw - 8, by + 6, '', { ...FONT_SMALL }).setOrigin(1, 0);
    this.playerHpText = this.add.text(bx + bw - 8, by + bh - 12, '', { ...FONT_SMALL }).setOrigin(1, 0);
    this.playerHpBar = this.add.graphics();
  }

  private createMsgBox() {
    const gfx = this.add.graphics();
    const y = 144;
    const mh = H - y;

    // メッセージ背景
    gfx.fillStyle(COL_MSG_BG);
    gfx.fillRect(0, y, W, mh);

    // 二重枠線
    gfx.lineStyle(2, COL_BORDER);
    gfx.strokeRect(2, y + 2, W - 4, mh - 4);
    gfx.lineStyle(1, COL_BORDER);
    gfx.strokeRect(5, y + 5, W - 10, mh - 10);

    this.msgText = this.add.text(14, y + 14, '', {
      ...FONT_MAIN, wordWrap: { width: W - 28 },
    });

    this.advPrompt = this.add.text(W - 16, H - 12, '▼', {
      ...FONT_MAIN, color: '#383838',
    }).setOrigin(1, 1).setVisible(false);
  }

  private createMoveButtons() {
    this.moveButtons = [];
    this.moveTexts = [];
    const bw = 148, bh = 30;
    const originX = 8, originY = 160;

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = originX + col * (bw + 8);
      const by = originY + row * (bh + 6);

      const btn = this.add.rectangle(bx + bw / 2, by + bh / 2, bw, bh, COL_MOVE_BG)
        .setStrokeStyle(2, COL_BORDER)
        .setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => this.selectMove(i));
      btn.on('pointerover', () => btn.setFillStyle(COL_MOVE_HL));
      btn.on('pointerout', () => btn.setFillStyle(COL_MOVE_BG));

      const label = this.add.text(bx + 8, by + 4, '', { ...FONT_SMALL });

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
    this.enemyNameText.setText(e.nameJa);
    this.enemyLvText.setText(`Lv${e.level}`);
    this.drawHpBar(this.enemyHpBar, 12, 34, 136, e.currentHp, e.maxHp);
    const eColor = TYPE_COLORS[e.types[0]] ?? 0xA8A878;
    this.enemySpriteRect.setFillStyle(eColor);
  }

  private refreshPlayerInfo() {
    const p = this.player;
    this.playerNameText.setText(p.nameJa);
    this.playerLvText.setText(`Lv${p.level}`);
    this.playerHpText.setText(`${p.currentHp}/${p.maxHp}`);
    this.drawHpBar(this.playerHpBar, 172, 118, 136, p.currentHp, p.maxHp);
  }

  private drawHpBar(gfx: Phaser.GameObjects.Graphics, x: number, y: number, w: number, cur: number, max: number) {
    gfx.clear();
    const ratio = max > 0 ? cur / max : 0;
    const barH = 5;

    // "HP" ラベル
    gfx.fillStyle(0x383838);
    gfx.fillRect(x, y + 1, 14, barH - 2);

    // バー背景
    const barX = x + 16;
    const barW = w - 16;
    gfx.fillStyle(COL_HP_BG);
    gfx.fillRect(barX, y, barW, barH);

    // バー前景
    const fillW = Math.floor(barW * ratio);
    const color = ratio > 0.5 ? 0x40c040 : ratio > 0.2 ? 0xf8c030 : 0xf04038;
    gfx.fillStyle(color);
    gfx.fillRect(barX, y, fillW, barH);

    // 枠
    gfx.lineStyle(1, COL_BORDER);
    gfx.strokeRect(barX, y, barW, barH);
  }

  private refreshMoveButtons() {
    const moves = this.player.moves;
    this.moveButtons.forEach((_btn, i) => {
      const move = moves[i];
      const typeTag = move ? move.type.toUpperCase().slice(0, 3) : '';
      this.moveTexts[i].setText(
        move ? `${i + 1} ${move.nameJa}  ${typeTag}\n  PP ${move.currentPp}/${move.pp}` : '',
      );
    });
  }

  private setMoveButtonsVisible(visible: boolean) {
    this.moveButtons.forEach(b => b.setVisible(visible));
    this.moveTexts.forEach(t => t.setVisible(visible));
  }
}
