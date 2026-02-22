import { GameLoader } from '@/components/GameLoader';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black">
      <h1 className="text-white text-base mb-2 font-mono tracking-widest">
        POKEMON RED/GREEN MVP
      </h1>
      <GameLoader />
      <p className="text-zinc-500 text-xs mt-2 font-mono">
        ↑↓←→ / WASD: 移動　Z / Enter / Space: 決定　Enter(フィールド): セーブ
      </p>
    </main>
  );
}
