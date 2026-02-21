# ADR-001: 技術スタック選定

## ステータス
承認済み

## コンテキスト
pret/pokered（Z80アセンブリ）をWeb技術で再構築する。対象PdMがエンタープライズで今後使う可能性が高い技術スタックを採用したい。

## 決定
- フロントエンド: Next.js 15 + Phaser 3 + TypeScript
- バックエンド: FastAPI + SQLAlchemy + MySQL 8
- テスト: Vitest + Playwright
- CI/CD: GitHub Actions
- インフラ: Azure App Service

## 理由
- Next.js + FastAPI はエンタープライズのモダン開発で標準的な組み合わせ
- Phaser.js はブラウザゲームの描画に特化し、ゲームロジック（systems/）はフレームワーク非依存の純粋関数で実装可能
- TypeScript strict mode で型安全を確保
- Vitest は Vite エコシステムと統合され、高速にテスト実行可能

## 却下した選択肢
- **エミュレータ方式（PyBoy）**: 即座にポケモンが動くが、移行プロジェクトの体験にならない
- **Unity WebGL**: ゲーム開発に最適だがエンタープライズとの関連が薄い
- **React + Canvas（Phaser なし）**: ゲームループを自作する必要があり学習コストが高い
