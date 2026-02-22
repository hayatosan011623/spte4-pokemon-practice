# SPEC-UI-001: UIレンダリング・アセット仕様

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-UI-001 |
| ステータス | DRAFT |
| 作成日 | 2026-02-22 |
| 最終更新 | 2026-02-22 |
| Phase | 1 |
| 優先度 | MUST |
| 関連仕様 | SPEC-BATTLE-001, SPEC-FIELD-002 |

## 1. 概要

Phaser 3 + phaser3-rex-plugins を用いたゲームUI・レンダリングの技術仕様を定義する。
Phase 1 では pokered（赤緑）のモノクロ4色Game Boy風UI、Phase 3-4 で pokecrystal（金銀）のGBCカラーUIに段階的に移行する。

## 2. 技術スタック

### コアライブラリ

| ライブラリ | バージョン | 用途 |
|-----------|----------|------|
| phaser | ^3.87+ | ゲームエンジン本体（Canvas/WebGL描画、シーン管理、入力、物理） |
| phaser3-rex-plugins | ^1.80+ | UI拡張（ダイアログ、テキストタイプライター、9スライス、BBCodeText）|
| next | 15.x | フレームワーク（App Router）。Phaserはクライアントのみで動作 |

### PokéRogueとの構成比較

PokéRogue:       Vite + Phaser 3.90 + phaser3-rex-plugins + TypeScript + Vitest
本プロジェクト:   Next.js 15 + Phaser 3.87+ + phaser3-rex-plugins + TypeScript + Vitest

rex-plugins の中から使用するプラグイン：

| プラグイン | 用途 | ポケモンUIでの対応 |
|-----------|------|-----------------|
| BBCodeText | リッチテキスト表示 | バトルログ（色付き・太字混在テキスト） |
| TextTyping | 文字送り演出 | 「ヒトカゲの こうげき！」のタイプライター表示 |
| NinePatch / NineSlice | 伸縮可能なUI枠 | メッセージウィンドウ・メニュー枠 |
| Dialog | 選択肢ダイアログ | バトルコマンド「たたかう/どうぐ/ポケモン/にげる」 |
| Buttons | ボタングループ | 技選択メニュー |
| GridTable | スクロールリスト | ポケモン一覧・道具一覧 |

## 3. Next.js + Phaser 統合方式

### 公式テンプレート（phaserjs/template-nextjs）ベース

frontend/src/ のディレクトリ構造：
frontend/src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx              ← タイトル画面
│   └── game/
│       └── page.tsx          ← ゲーム画面（Phaser埋込み）
├── game/                     ← Phaser ゲームコード
│   ├── PhaserGame.tsx        ← React↔Phaser ブリッジコンポーネント
│   ├── EventBus.ts           ← イベントバス（React↔Phaser通信）
│   ├── main.ts               ← Phaser.Game 初期化（configオブジェクト）
│   ├── scenes/
│   ├── systems/
│   ├── ui/
│   ├── types/
│   └── data/

### PhaserGame.tsx（SSR回避 + Reactブリッジ）
```tsx
'use client';

import { forwardRef, useEffect, useLayoutEffect, useRef } from 'react';
import StartGame from '@/game/main';
import { EventBus } from '@/game/EventBus';

export interface IRefPhaserGame {
  game: Phaser.Game | null;
  scene: Phaser.Scene | null;
}

const PhaserGame = forwardRef<IRefPhaserGame, { currentActiveScene?: (scene: Phaser.Scene) => void }>(
  function PhaserGame({ currentActiveScene }, ref) {
    const game = useRef<Phaser.Game | null>(null);

    useLayoutEffect(() => {
      if (game.current === null) {
        game.current = StartGame('game-container');

        if (typeof ref === 'function') {
          ref({ game: game.current, scene: null });
        } else if (ref) {
          ref.current = { game: game.current, scene: null };
        }
      }

      return () => {
        if (game.current) {
          game.current.destroy(true);
          game.current = null;
        }
      };
    }, [ref]);

    useEffect(() => {
      EventBus.on('current-scene-ready', (scene: Phaser.Scene) => {
        if (currentActiveScene) currentActiveScene(scene);
        if (typeof ref === 'function') {
          ref({ game: game.current, scene });
        } else if (ref) {
          ref.current = { game: game.current!, scene };
        }
      });

      return () => { EventBus.removeListener('current-scene-ready'); };
    }, [currentActiveScene, ref]);

    return <div id="game-container" />;
  }
);

export default PhaserGame;
```

### EventBus.ts
```typescript
import Phaser from 'phaser';

export const EventBus = new Phaser.Events.EventEmitter();
```

### Phaser Game Config（main.ts）
```typescript
import Phaser from 'phaser';
import RexUIPlugin from 'phaser3-rex-plugins/templates/ui/ui-plugin';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { FieldScene } from './scenes/FieldScene';
import { BattleScene } from './scenes/BattleScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 160,
  height: 144,
  zoom: 3,
  pixelArt: true,
  parent: 'game-container',
  backgroundColor: '#e0f8d0',
  scene: [BootScene, TitleScene, FieldScene, BattleScene],
  plugins: {
    scene: [
      { key: 'rexUI', plugin: RexUIPlugin, mapping: 'rexUI' },
    ],
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: false,
    pixelArt: true,
    roundPixels: true,
  },
};

export default function StartGame(containerId: string): Phaser.Game {
  return new Phaser.Game({ ...config, parent: containerId });
}
```

## 4. アセット（画像素材）

### Phase 1: pokered（モノクロ4色 Game Boy風）

pokered リポジトリの gfx/ フォルダから抽出。

| 素材カテゴリ | pokered パス | ファイル形式 | 用途 |
|------------|-------------|-----------|------|
| ポケモン前面 | gfx/pokemon/front/*.png | 56×56 PNG (モノクロ) | バトル画面・図鑑 |
| ポケモン背面 | gfx/pokemon/back/*.png | 32×32 PNG (モノクロ) | バトル画面（自分側） |
| キャラクター | gfx/sprites/*.png | 16×16 PNG | フィールド上のキャラ |
| マップタイル | gfx/tilesets/*.png | 8×8タイル PNG | マップ描画 |
| バトルUI | gfx/battle/*.png | 各種サイズ | HPバー・ステータス枠 |
| フォント | gfx/font/*.png | 8×8タイル | ゲーム内テキスト |

### アセット変換スクリプト

legacy/scripts/convert_sprites.py でスプライトシートに変換。出力先：
frontend/public/assets/
├── sprites/
│   ├── pokemon-front.png       ← 151匹を1枚のスプライトシートに
│   ├── pokemon-front.json      ← アトラスJSON（Phaser用）
│   ├── pokemon-back.png
│   ├── pokemon-back.json
│   ├── characters.png
│   └── characters.json
├── tilesets/
│   ├── overworld.png
│   └── indoor.png
├── ui/
│   ├── battle-hud.png
│   ├── menu-frame.png          ← 9スライス用
│   └── font.png
└── maps/
├── pallet-town.json        ← Tiled エディタ出力
├── route-1.json
├── viridian-city.json
├── viridian-forest.json
└── pewter-city.json

### Phase 3-4 でのアセット切り替え（金銀カラー化）

pokecrystal の gfx/ からカラー版スプライトを抽出。
フィーチャーフラグで切り替え:
  config.ts: generation = 1 → pokered assets
  config.ts: generation = 2 → pokecrystal assets

## 5. UI コンポーネント仕様

### 5-1. バトル画面レイアウト（Game Boy 160×144）
┌──────────────────────────────┐
│  [敵ポケモン名]    Lv.XX     │  ← 上段: 敵情報
│  ████████░░ HP              │
│          ┌──────┐            │
│          │敵sprite│           │  ← 敵ポケモンスプライト（前面）
│          └──────┘            │
│  ┌──────┐                    │
│  │自sprite│                   │  ← 自ポケモンスプライト（背面）
│  └──────┘                    │
│  [自ポケモン名]    Lv.XX     │  ← 下段: 自情報
│  ████████░░ HP  XXX/XXX     │
│┌────────────────────────────┐│
││ たたかう    どうぐ          ││  ← コマンドメニュー
││ ポケモン    にげる          ││
│└────────────────────────────┘│
└──────────────────────────────┘

### 5-2. rex-plugins によるUI実装例
```typescript
// バトルメニュー（rex Dialog プラグイン）
const battleMenu = this.rexUI.add.dialog({
  background: this.rexUI.add.ninePatch({
    // menu-frame.png を9スライスで伸縮
  }),
  choices: [
    createButton(this, 'たたかう'),
    createButton(this, 'どうぐ'),
    createButton(this, 'ポケモン'),
    createButton(this, 'にげる'),
  ],
  space: { left: 8, right: 8, top: 8, bottom: 8, choice: 4 },
});

// テキストタイプライター演出
const textTyping = this.rexUI.add.BBCodeText(x, y, '', {
  fontFamily: 'PokemonGB',
  fontSize: '8px',
  color: '#000000',
});
this.plugins.get('rexTextTyping').add(textTyping, {
  speed: 50,  // 1文字50ms
});
textTyping.typing.start('ヒトカゲ の こうげき！\nひっかく！');
```

### 5-3. フィールド画面
```typescript
// Tiled JSON マップの読み込み
this.load.tilemapTiledJSON('pallet-town', 'assets/maps/pallet-town.json');
this.load.image('overworld-tiles', 'assets/tilesets/overworld.png');

// マップ生成
const map = this.make.tilemap({ key: 'pallet-town' });
const tileset = map.addTilesetImage('overworld', 'overworld-tiles');
const groundLayer = map.createLayer('ground', tileset);
const collisionLayer = map.createLayer('collision', tileset);
collisionLayer.setCollisionByProperty({ collides: true });

// プレイヤースプライト（16×16、4方向アニメーション）
this.player = this.add.sprite(x, y, 'characters', 'player-down-0');
this.physics.add.collider(this.player, collisionLayer);
```

## 6. Game Boy 表示パラメータ

| パラメータ | 値 | 説明 |
|-----------|-----|------|
| 解像度 | 160×144 | Game Boy のネイティブ解像度 |
| ズーム | 3x（480×432で表示） | ブラウザでの見やすさ |
| カラーパレット | 4色 (#e0f8d0, #88c070, #346856, #081820) | Game Boy 緑パレット |
| タイルサイズ | 8×8 px | pokered のタイルサイズ |
| スプライトサイズ | 16×16 px（キャラ）、56×56 px（ポケモン前面） | pokered 準拠 |
| フレームレート | 60fps | Phaser デフォルト |
| pixelArt | true | ドット絵のアンチエイリアス無効 |

## 7. 受入基準

- AC-1: Phaser が Next.js 内で正常に起動し、160×144 の Game Boy 風画面が表示される
- AC-2: pokered の gfx/ からスプライトシートが生成され、Phaser でロードできる
- AC-3: rex-plugins の NinePatch でメニュー枠が正しく伸縮表示される
- AC-4: TextTyping で「ヒトカゲ の こうげき！」が1文字ずつ表示される
- AC-5: Tiled JSON マップが読み込まれ、タイルが正しく描画される
- AC-6: プレイヤーキャラが4方向に移動し、衝突判定が動作する
- AC-7: pixelArt: true でドット絵がぼやけずに表示される
- AC-8: ブラウザのリサイズに対して Scale.FIT で自動調整される

## 8. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | tests/unit/ui/phaser-config.test.ts | Phaser Config の値が仕様通りか |
| E2E | tests/e2e/battle-ui.spec.ts | バトル画面のUI要素が全て表示されるか |
| E2E | tests/e2e/field-movement.spec.ts | フィールド移動・マップ遷移が動作するか |

## 9. 実装先

| ファイル | 内容 |
|---------|------|
| frontend/src/game/PhaserGame.tsx | React↔Phaser ブリッジ |
| frontend/src/game/EventBus.ts | イベントバス |
| frontend/src/game/main.ts | Phaser Game Config + rex-plugins 登録 |
| frontend/src/game/scenes/BootScene.ts | アセット読み込み |
| frontend/src/game/scenes/BattleScene.ts | バトルUI |
| frontend/src/game/scenes/FieldScene.ts | フィールドUI |
| frontend/src/game/ui/BattleMenu.ts | rex Dialog バトルメニュー |
| frontend/src/game/ui/MessageBox.ts | rex TextTyping メッセージ枠 |
| frontend/src/game/ui/HealthBar.ts | HPバー描画 |
| legacy/scripts/convert_sprites.py | スプライトシート変換 |

## 10. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2026-02-22 | 初版作成 | Claude Code |
