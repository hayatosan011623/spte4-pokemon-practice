# QUICKSTART.md — Claude Code 完全起動ガイド

**リポジトリ: spte4-pokemon-practice**

このファイルは、ダウンロードしたファイル一式をPCに配置し、Claude Codeで開発を開始するまでの**完全な手順**です。

---

## 前提条件（先にインストールしておくもの）

```
✅ Node.js 20+      → https://nodejs.org/
✅ Python 3.11+     → https://www.python.org/
✅ Git              → https://git-scm.com/
✅ GitHub CLI (gh)  → https://cli.github.com/
✅ Claude Code      → npm install -g @anthropic-ai/claude-code
✅ GitHub アカウント → https://github.com/ (ログイン済み、gh auth login 完了)
```

確認コマンド：
```bash
node -v       # v20.x.x
python3 -V    # 3.11.x+
git -v        # git version 2.x.x
gh --version  # gh version 2.x.x
claude -v     # claude-code のバージョン
gh auth status  # Logged in to github.com
```

---

## Step 1: ファイル配置（5分）

ダウンロードしたファイルを以下の構造で配置してください。

```bash
mkdir spte4-pokemon-practice
cd spte4-pokemon-practice

# 以下の構造でファイルを配置：
#
# spte4-pokemon-practice/
# ├── CLAUDE.md
# ├── SETUP.md
# ├── SDD-WORKFLOW.md
# ├── QUICKSTART.md          ← このファイル
# ├── .gitignore
# ├── .claude/
# │   └── commands/
# │       ├── analyze-legacy.md
# │       ├── create-spec.md
# │       ├── create-test.md
# │       ├── implement.md
# │       ├── update-spec.md
# │       ├── check-gate.md
# │       └── spec-status.md
# ├── .github/
# │   ├── ISSUE_TEMPLATE/
# │   │   └── spec-issue.yml
# │   ├── pull_request_template.md
# │   └── workflows/
# │       └── ci.yml
# ├── specs/
# │   ├── SPEC-RULES.md
# │   ├── SPEC-API-001.md
# │   ├── battle/
# │   │   ├── SPEC-BATTLE-001.md
# │   │   ├── SPEC-BATTLE-002.md
# │   │   ├── SPEC-BATTLE-003.md
# │   │   └── SPEC-BATTLE-004.md
# │   ├── data/
# │   │   ├── SPEC-DATA-001.md
# │   │   └── SPEC-DATA-002.md
# │   └── field/
# │       ├── SPEC-FIELD-001.md
# │       └── SPEC-FIELD-002.md
# └── docs/
#     └── adr/
#         └── ADR-001-tech-stack.md
```

---

## Step 2: Git 初期化 + GitHub リポジトリ作成（3分）

```bash
cd spte4-pokemon-practice

# Git 初期化
git init

# pokered をサブモジュールとして追加（レガシーソース取得）
git submodule add https://github.com/pret/pokered.git legacy/pokered

# 初回コミット
git add -A
git commit -m "chore: initial project setup with SDD framework"

# GitHub にリポジトリ作成 & push
gh repo create spte4-pokemon-practice --public --source=. --push
```

**確認：**
```bash
ls legacy/pokered/engine/battle/core.asm
# → ファイルが表示されればOK
```

---

## Step 3: Claude Code 起動（ここから全て Claude Code が実行）

```bash
cd spte4-pokemon-practice
claude
```

Claude Code が起動したら、以下をコピペして送信してください：

---

### 🟢 最初の指示（コピペ用）

```
このプロジェクトの CLAUDE.md を読んでプロジェクト概要を理解してください。
その後、SETUP.md のステップ2から順に実行してください。
（ステップ1のGit初期化は完了済みです）

具体的には：
1. frontend/ を Next.js で初期化
2. Phaser, Vitest, Playwright をインストール
3. package.json にテストスクリプトを追加
4. vitest.config.ts を作成
5. backend/ を FastAPI で初期化
6. 完了したらコミットしてください

コミットメッセージ: "chore: initialize frontend and backend projects"
```

---

### 🟡 環境構築完了後、Phase 0 開始の指示（コピペ用）

```
環境構築が完了しました。Phase 0（レガシー解析・仕様化）を開始してください。

SDD-WORKFLOW.md を読んで全体フローを理解した上で、以下を順に実行してください：

1. legacy/pokered/engine/battle/core.asm を読んで、
   ダメージ計算（CalculateDamage）のロジックを解析してください。
   解析結果を legacy/analysis/battle-engine-analysis.md に保存してください。

2. 解析結果をもとに、specs/battle/SPEC-BATTLE-001.md の受入基準（AC）の
   数値が正しいか検証してください。間違いがあれば修正してください。

3. SPEC-BATTLE-001 に基づいてテストコードを生成してください：
   - frontend/tests/unit/battle/damage-calculation.test.ts
   - frontend/tests/pokered-parity/damage-parity.test.ts
   テストはRED（実装がないのでFail）で正しいです。

4. コミットしてください。
   コミットメッセージ: "docs(spec): analyze pokered damage calculation and create tests"
```

---

### 🔵 残りの仕様書を完成させる指示（コピペ用）

```
次に、未完成の仕様書（TODOマークがあるもの）を順に完成させてください。

specs/SPEC-RULES.md のマスターリスト（セクション6）を確認し、
以下の順序で作業してください：

1. SPEC-BATTLE-002（タイプ相性）
   → legacy/pokered/data/types/type_matchups.asm を解析
   → 仕様書の内容を検証・補完
   → テストコード生成

2. SPEC-BATTLE-003（捕獲率）
   → legacy/pokered/engine/battle/core.asm の捕獲判定を解析
   → 仕様書を完成
   → テストコード生成

3. SPEC-BATTLE-004（経験値）
   → 同様に解析→仕様書完成→テスト

4. SPEC-FIELD-001（エンカウント）
   → legacy/pokered/engine/overworld/ を解析→仕様書→テスト

5. SPEC-FIELD-002（マップ遷移）
   → legacy/pokered/data/maps/ を解析→仕様書→テスト

6. SPEC-DATA-001（ポケモンデータ）— 仕様書は完成済み
   → データ変換スクリプト legacy/scripts/convert_pokemon.py を作成
   → frontend/src/game/data/pokemon.json を生成
   → テストコード生成

7. SPEC-DATA-002（技データ）
   → 同様に解析→仕様書完成→変換スクリプト→テスト

各仕様書完成ごとにコミットしてください。
全て完了したら /spec-status で進捗を報告してください。
```

---

### 🟣 Gate 0 確認の指示（コピペ用）

```
/check-gate 0

全条件を満たしていれば、Phase 1 に進みます。
満たしていない場合は、不足項目を教えてください。
```

---

### 🔴 Phase 1 実装開始の指示（コピペ用）

```
Gate 0 が通過しました。Phase 1（MVP実装）を開始してください。

SDD-WORKFLOW.md のセクション3-1「実装の依存順序」に従って、
Layer 1 から順に実装してください。

実装順序：
1. 型定義（types/Pokemon.ts, Move.ts, Battle.ts, SaveData.ts）
2. ゲームデータJSON（data/pokemon.json, moves.json, type-chart.json 等）
3. TypeChart (systems/TypeChart.ts) ← SPEC-BATTLE-002
4. BattleSystem (systems/BattleSystem.ts) ← SPEC-BATTLE-001
5. CaptureSystem (systems/CaptureSystem.ts) ← SPEC-BATTLE-003
6. ExpSystem (systems/ExpSystem.ts) ← SPEC-BATTLE-004
7. EncounterSystem (systems/EncounterSystem.ts) ← SPEC-FIELD-001

各機能について：
- 対応する仕様書を読む
- テストを確認する
- 実装する
- テストを実行してGREENを確認する
- コミットする

バックエンドは SPEC-API-001.md に従って：
8. backend/app/models.py（テーブル定義）
9. backend/app/routers/auth.py（認証API）
10. backend/app/routers/save.py（セーブAPI）
11. backend/app/middleware/audit_log.py（監査ログ）

Phaser シーン（バトル画面・フィールド画面）は最後に実装してください。
```

---

## トラブルシューティング

| 問題 | 解決策 |
|------|--------|
| `claude` コマンドが見つからない | `npm install -g @anthropic-ai/claude-code` |
| `gh repo create` がエラー | `gh auth login` でGitHubにログイン |
| pokered の submodule が空 | `git submodule update --init --recursive` |
| Claude Code が CLAUDE.md を読まない | プロジェクトルートで `claude` を起動しているか確認 |
| npm install がエラー | Node.js 20+か確認。`node -v` |
| Python が見つからない | `python3` で試す。Mac: `brew install python` |
| テストが実行できない | `cd frontend && npm install` を先に実行 |
| Claude Code のコンテキストが溢れる | `/compact` でコンテキストを圧縮 |

---

## 参考：全体の所要時間の目安

| ステップ | 所要時間 |
|---------|---------|
| Step 1-2: 環境構築 | 10-15分 |
| Step 3: Phase 0（解析・仕様化） | 2-4時間（Claude Codeが主に作業） |
| Gate 0 確認 | 15分 |
| Phase 1: 実装 | 4-8時間（Claude Codeが主に作業） |
| Gate 1 確認 | 30分 |

**PdM（あなた）の主な作業**: 仕様書のレビュー、受入基準の妥当性確認、Gate判定
**Claude Code の主な作業**: pokered解析、仕様書生成、テスト生成、実装、コミット
