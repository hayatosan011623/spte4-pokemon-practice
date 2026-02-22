'use client';

/**
 * Phaser ゲームの React ラッパー（SSR-safe）
 * Next.js の dynamic import + ssr:false で読み込む
 */

import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from '@/game/scenes/BootScene';
import { FieldScene } from '@/game/scenes/FieldScene';
import { BattleScene } from '@/game/scenes/BattleScene';

const GAME_WIDTH = 320;
const GAME_HEIGHT = 288;

export default function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (gameRef.current || !containerRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      backgroundColor: '#000000',
      scene: [BootScene, FieldScene, BattleScene],
      parent: containerRef.current,
      pixelArt: true,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
      },
    };

    gameRef.current = new Phaser.Game(config);

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: '640px',
        height: '576px',
        imageRendering: 'pixelated',
      }}
    />
  );
}
