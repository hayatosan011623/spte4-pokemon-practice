# SETUP.md — プロジェクト初期セットアップ手順

## このファイルについて

このファイルは、Claude Code で本プロジェクトを開始するための完全な手順書です。
Claude Code に以下のように指示してください：

```
SETUP.md を読んで、ステップ1から順に実行してください。
```

---

## ステップ1: Git 初期化と pokered 取得

```bash
cd spte4-pokemon-practice
git init
git submodule add https://github.com/pret/pokered.git legacy/pokered
```

**確認:** `legacy/pokered/engine/battle/core.asm` が存在すること。

---

## ステップ2: フロントエンド初期化

```bash
npx create-next-app@latest frontend --typescript --tailwind --app --src-dir --no-import-alias
cd frontend
npm install phaser
npm install -D vitest @vitest/coverage-v8 @playwright/test
cd ..
```

**確認:** `frontend/package.json` が存在すること。

---

## ステップ3: package.json にテストスクリプト追加

`frontend/package.json` の `scripts` に以下を追加：

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:parity": "vitest run tests/pokered-parity/",
    "test:stats": "vitest run tests/statistical/",
    "typecheck": "tsc --noEmit"
  }
}
```

---

## ステップ4: vitest.config.ts 作成

`frontend/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/game/**/*.ts'],
      exclude: ['src/game/scenes/**', 'src/game/ui/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
```

---

## ステップ5: tsconfig.json パスエイリアス確認

`frontend/tsconfig.json` に以下が含まれていることを確認（Next.js が自動生成するはず）：

```json
{
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

---

## ステップ6: バックエンド初期化

```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install fastapi uvicorn sqlalchemy pymysql alembic pytest httpx
pip freeze > requirements.txt
cd ..
```

---

## ステップ7: ディレクトリ構造確認

以下のディレクトリが存在することを確認：

```
spte4-pokemon-practice/
├── CLAUDE.md                     ✅
├── SETUP.md                      ✅（このファイル）
├── specs/
│   ├── SPEC-RULES.md             ✅
│   ├── battle/
│   │   ├── SPEC-BATTLE-001.md    ✅
│   │   └── SPEC-BATTLE-002.md    ✅
│   ├── field/
│   └── data/
│       └── SPEC-DATA-001.md      ✅
├── .claude/commands/
│   ├── analyze-legacy.md         ✅
│   ├── create-spec.md            ✅
│   ├── create-test.md            ✅
│   ├── implement.md              ✅
│   ├── update-spec.md            ✅
│   ├── check-gate.md             ✅
│   └── spec-status.md            ✅
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   └── spec-issue.yml        ✅
│   ├── pull_request_template.md   ✅
│   └── workflows/ci.yml          ✅
├── legacy/
│   ├── pokered/                   ✅（git submodule）
│   ├── analysis/
│   └── scripts/
├── frontend/                      ✅（Next.js プロジェクト）
├── backend/                       ✅（FastAPI プロジェクト）
└── docs/
```

---

## ステップ8: 最初のコミット

```bash
git add -A
git commit -m "chore: initial project setup with SDD framework"
```

---

## ステップ9: Phase 0 開始 — pokered 解析

セットアップが完了しました。Phase 0 を開始します。
Claude Code に以下のように指示してください：

```
Phase 0 を開始します。以下の順序で作業してください：

1. /analyze-legacy engine/battle/core.asm CalculateDamage
   → ダメージ計算のアセンブリを解析して legacy/analysis/ に保存

2. specs/battle/SPEC-BATTLE-001.md を確認し、
   pokered の実際のコードと照合して、受入基準の数値が正しいか検証

3. /create-test SPEC-BATTLE-001
   → テストコードを生成（RED状態で正しい）

4. 同様に SPEC-BATTLE-002, SPEC-DATA-001 のテストを生成

5. /spec-status で進捗を確認
```

---

## 以降の作業フロー

Phase 0 の作業は以下のサイクルを繰り返す：

```
pokered 解析 → 仕様書作成/更新 → テスト生成 → 次の仕様へ
```

全ての仕様書が APPROVED になったら `/check-gate 0` で Gate 0 を確認し、Phase 1 に進む。
