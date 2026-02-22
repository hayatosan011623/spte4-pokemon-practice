/**
 * BootScene — ゲーム初期化・セーブロード
 */

import Phaser from 'phaser';
import { loadGame } from '@/game/utils/SaveManager';
import { makeBattleMon } from '@/game/utils/PokemonFactory';
import { expForLevel } from '@/game/systems/ExperienceSystem';
import { generateAllTextures } from '@/game/utils/TextureGen';
import type { GameState, BattleMove } from '@/game/types/GameState';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    // ランタイムドット絵テクスチャ生成
    generateAllTextures(this);

    const saved = loadGame();
    if (saved) {
      this.scene.start('FieldScene', { gameState: saved });
      return;
    }

    // ゼニガメ lv10 を初期ポケモンとして生成
    const squirtle = makeBattleMon(
      7, // Squirtle
      10,
      SQUIRTLE_MOVES,
      'medium_slow',
      9, // DV
    );
    squirtle.currentExp = expForLevel(10, 'medium_slow'); // 560

    const gameState: GameState = {
      party: [squirtle],
      mapId: 0x00, // マサラタウン
      playerX: 4,
      playerY: 7,
      brockDefeated: false,
    };

    this.scene.start('FieldScene', { gameState });
  }
}

const SQUIRTLE_MOVES: BattleMove[] = [
  {
    id: 33,
    name: 'Tackle',
    nameJa: 'たいあたり',
    power: 35,
    type: 'normal',
    accuracy: 100,
    pp: 35,
    currentPp: 35,
  },
  {
    id: 39,
    name: 'Tail Whip',
    nameJa: 'しっぽをふる',
    power: 0,
    type: 'normal',
    accuracy: 100,
    pp: 30,
    currentPp: 30,
  },
  {
    id: 145,
    name: 'Bubble',
    nameJa: 'あわ',
    power: 20,
    type: 'water',
    accuracy: 100,
    pp: 30,
    currentPp: 30,
  },
  {
    id: 55,
    name: 'Water Gun',
    nameJa: 'みずでっぽう',
    power: 40,
    type: 'water',
    accuracy: 100,
    pp: 25,
    currentPp: 25,
  },
];
