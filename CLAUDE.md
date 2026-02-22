# CLAUDE.md — ポケモン赤緑モダナイゼーション

## プロジェクト概要

pret/pokered（ポケモン赤緑、1996年、Z80アセンブリ）を Next.js + FastAPI のモダンWebアプリとして再構築するプロジェクト。仕様駆動開発（SDD）により「仕様書→テスト→実装」の順で進める。PdM候補生向けレガシーモダナイゼーション教材を兼ねる。

## アーキテクチャ

- フロントエンド: Next.js 15 (App Router) + Phaser 3.87+ + phaser3-rex-plugins + TypeScript (strict)
- Phaser統合: phaserjs/template-nextjs ベース（PhaserGame.tsx + EventBus.ts）
- アセット: pokered gfx/ から抽出（Phase 1: モノクロ4色 → Phase 3-4: 金銀カラー）
- バックエンド: FastAPI 0.110+ + SQLAlchemy 2.0 + MySQL 8
- テスト: Vitest (単体/現新/統計) + Playwright (E2E)
- CI/CD: GitHub Actions
- インフラ: Azure App Service

## ディレクトリ構造

```
spte4-pokemon-practice/
├── CLAUDE.md              ← このファイル
├── specs/                 ← 仕様書（SDD の核心）
│   ├── SPEC-RULES.md      ← 仕様書の書き方ルール
│   ├── SPEC-API-001.md    ← API・テーブル定義
│   ├── battle/            ← バトル関連仕様
│   ├── field/             ← フィールド関連仕様
│   └── data/              ← データ定義仕様
├── legacy/                ← レガシー（読み取り専用）
│   ├── pokered/           ← git submodule（変更禁止）
│   ├── analysis/          ← 解析結果
│   └── scripts/           ← データ変換スクリプト
├── frontend/              ← Next.js + Phaser
├── backend/               ← FastAPI
└── docs/                  ← ドキュメント
```

## 開発コマンド

```bash
# フロントエンド
cd frontend && npm run dev              # 開発サーバー
cd frontend && npm test                 # 単体テスト
cd frontend && npm run test:parity      # 現新テスト（pokered突合）
cd frontend && npm run test:stats       # 統計テスト
cd frontend && npx playwright test      # E2Eテスト

# バックエンド
cd backend && uvicorn app.main:app --reload
cd backend && pytest

# データ変換
cd legacy/scripts && python convert_all.py
```

## 仕様駆動開発（SDD）ワークフロー

このプロジェクトでは、全ての機能を以下のフローで開発する。

```
1. 解析:   pokered のアセンブリを読み、ロジックを理解する
2. 仕様化: specs/ に仕様書を作成する（SPEC-RULES.md に従う）
3. テスト: 仕様の受入基準に基づくテストを作成する（RED状態）
4. 実装:   テストをGREENにする実装を作成する
5. 検証:   現新テストで pokered の正解データと突合する
6. PR:     全テスト Pass を確認し、PR を作成する
```

**重要: 仕様書が存在しない機能の実装は行わない。**

## コミット規約 (Conventional Commits)

```
feat(battle): implement damage calculation (SPEC-BATTLE-001)
fix(battle): correct STAB bonus rounding
test(parity): add type effectiveness validation
docs(spec): update SPEC-BATTLE-001 acceptance criteria
refactor(battle): extract damage formula into pure function
chore: update dependencies
```

## ブランチ戦略

- `main` — 本番（直接push禁止、PRのみ）
- `feat/SPEC-XXX-NNN` — 仕様IDに対応する機能ブランチ
- `fix/ISSUE-NNN` — バグ修正
- `docs/SPEC-XXX-NNN` — 仕様書作成・更新

## コーディング規約

### TypeScript (frontend)
- strict mode 必須、any 禁止
- ゲームロジック（systems/）は純粋関数として実装（副作用なし）
- ゲームデータは全て JSON（data/）で管理、ハードコード禁止
- describe/test の命名に仕様ID・受入基準IDを含める

### Python (backend)
- type hints 必須
- Pydantic でスキーマ定義
- SQLAlchemy 2.0 スタイル

## テスト方針

| 種類 | 場所 | 用途 |
|------|------|------|
| 単体テスト | tests/unit/ | 純粋関数のロジック検証 |
| 現新テスト | tests/pokered-parity/ | pokered正解データとの突合 |
| 統計テスト | tests/statistical/ | 確率系ロジック（10万回試行） |
| 統合テスト | tests/integration/ | API→DB→レスポンス |
| E2Eテスト | tests/e2e/ | ユーザーシナリオ全体 |

## レガシー参照ルール

- pokered は `legacy/pokered/` に submodule 配置
- **pokered 内のファイルは絶対に変更しない**
- 解析結果は `legacy/analysis/` に Markdown で保存
- データ変換は `legacy/scripts/` の Python スクリプトで実行
- 仕様書には必ず pokered の出典（ファイル名 + 関数名 + 行番号）を記載

## Phase 構成

- Phase 0: レガシー解析・仕様化（コードを書かない。仕様書とテストケースのみ）
- Phase 1: MVP実装（マサラ→ニビ＋タケシ戦）
- Phase 2: 精緻化 + DevOps
- Phase 3: 金銀仕様策定
- Phase 4: 金銀実装

## 現在のPhase: Phase 0（仕様化）

Gate 0 通過条件:
- [ ] 必須仕様書8件が全て作成・レビュー済み
- [ ] データ変換スクリプトが動作し151匹のJSONが生成
- [ ] テストケースが30件以上（RED状態で可）
- [ ] MVPスコープがIssueとして登録済み
