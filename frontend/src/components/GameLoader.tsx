'use client';

/**
 * Phaser ゲームローダー（クライアントコンポーネント）
 * dynamic + ssr:false はクライアントコンポーネント内でのみ使用可能
 */

import dynamic from 'next/dynamic';

const PhaserGame = dynamic(() => import('@/game/PhaserGame'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: '640px',
        height: '576px',
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff',
        fontFamily: 'monospace',
        fontSize: '12px',
      }}
    >
      Loading...
    </div>
  ),
});

export function GameLoader() {
  return <PhaserGame />;
}
