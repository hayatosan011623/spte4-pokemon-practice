# SDD-WORKFLOW.md — 仕様駆動開発ワークフロー

本プロジェクトにおける仕様駆動開発（SDD）の全体フロー、各Phaseの作業手順、
Claude Code への指示テンプレートを定義する。

---

## 1. 全体フロー

```
┌─────────────────────────────────────────────────────────────┐
│ Phase 0: レガシー解析・仕様化                                 │
│                                                             │
│   pokered解析 → 仕様書作成 → レビュー → テスト生成（RED）    │
│                                                             │
│   使用コマンド:                                              │
│     /analyze-legacy  → 解析                                  │
│     /create-spec     → 仕様書作成                             │
│     /create-test     → テスト生成                             │
│     /spec-status     → 進捗確認                               │
│     /check-gate 0    → Gate 0 確認                            │
│                                                             │
│   ★ Gate 0: 仕様書8件APPROVED + テスト30件以上                │
├─────────────────────────────────────────────────────────────┤
│ Phase 1: MVP実装                                             │
│                                                             │
│   仕様書を読む → 実装 → テストGREEN → コミット → PR         │
│                                                             │
│   使用コマンド:                                              │
│     /implement       → 仕様に従い実装                         │
│     /check-gate 1    → Gate 1 確認                            │
│                                                             │
│   ★ Gate 1: 現新テスト95%Pass + カバレッジ90%                │
├─────────────────────────────────────────────────────────────┤
│ Phase 2: 精緻化 + DevOps                                     │
│   （第三章スコープ外）                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Phase 0 作業手順

### 2-1. 作業の全体順序

```
Week 1: 環境構築 + pokered構造理解
  Day 1-2: SETUP.md に従い環境構築
  Day 3-5: pokered の主要ファイルを解析

Week 2: バトル仕様書作成
  SPEC-BATTLE-001（ダメージ計算）
  SPEC-BATTLE-002（タイプ相性）
  SPEC-BATTLE-003（捕獲率）
  SPEC-BATTLE-004（経験値）

Week 3: フィールド・データ仕様書作成
  SPEC-FIELD-001（エンカウント）
  SPEC-FIELD-002（マップ遷移）
  SPEC-DATA-001（ポケモンデータ）— 作成済み
  SPEC-DATA-002（技データ）

Week 4: データ変換 + テスト生成 + Gate 0
  変換スクリプト作成・実行
  PokéAPI照合
  テストケース生成（RED）
  Gate 0 チェック
```

### 2-2. 1つの仕様書を作成する完全な手順

Claude Code に以下の順で指示する：

```
# ステップ1: pokered 解析
/analyze-legacy engine/battle/core.asm CalculateDamage

# ステップ2: 仕様書作成
/create-spec SPEC-BATTLE-001

# ステップ3: 仕様書レビュー
# PdMが仕様書を読み、以下を確認：
# - 受入基準の数値は正しいか？
# - 境界値は十分か？
# - テスト方針は適切か？
# → 問題なければ仕様書のステータスを APPROVED に変更

# ステップ4: テスト生成
/create-test SPEC-BATTLE-001

# ステップ5: コミット
git add specs/battle/SPEC-BATTLE-001.md frontend/tests/
git commit -m "docs(spec): create SPEC-BATTLE-001 with test cases"
```

### 2-3. データ変換の手順

```
# Claude Code に指示：
legacy/pokered/data/pokemon/base_stats/ 配下の全 .asm ファイルを解析して、
frontend/src/game/data/pokemon.json に変換する Python スクリプトを
legacy/scripts/convert_pokemon.py として作成してください。

SPEC-DATA-001 のスキーマに従ってください。
変換後、PokéAPI と照合するテストも作成してください。
```

---

## 3. Phase 1 作業手順

### 3-1. 実装の依存順序

```
Layer 1（依存なし）:
  ├── Pokemon型定義 (types/Pokemon.ts)
  ├── Move型定義 (types/Move.ts)
  ├── Battle型定義 (types/Battle.ts)
  └── ゲームデータJSON (data/)

Layer 2（Layer 1に依存）:
  ├── TypeChart (systems/TypeChart.ts)     ← SPEC-BATTLE-002
  └── ExpSystem (systems/ExpSystem.ts)     ← SPEC-BATTLE-004

Layer 3（Layer 1-2に依存）:
  ├── BattleSystem (systems/BattleSystem.ts) ← SPEC-BATTLE-001
  ├── CaptureSystem (systems/CaptureSystem.ts) ← SPEC-BATTLE-003
  └── EncounterSystem (systems/EncounterSystem.ts) ← SPEC-FIELD-001

Layer 4（Layer 1-3に依存）:
  ├── BattleScene (scenes/BattleScene.ts)
  ├── FieldScene (scenes/FieldScene.ts)    ← SPEC-FIELD-002
  └── SaveAPI (backend/app/routers/save.py)
```

### 3-2. 1つの機能を実装する完全な手順

```
# ステップ1: 仕様確認
specs/battle/SPEC-BATTLE-001.md を読んで、
計算式と受入基準を確認してください。

# ステップ2: 実装
/implement SPEC-BATTLE-001

# ステップ3: テスト確認
cd frontend && npm test

# ステップ4: コミット + PR
git checkout -b feat/SPEC-BATTLE-001-damage-calc
git add -A
git commit -m "feat(battle): implement damage calculation (SPEC-BATTLE-001)"
gh pr create --title "SPEC-BATTLE-001: ダメージ計算実装" --body "Closes #XX"
```

---

## 4. Claude Code への指示テンプレート集

### Phase 0: 一括解析指示

```
Phase 0 の仕様書作成を開始してください。

1. まず legacy/pokered/ の以下のファイルを順に解析してください：
   - engine/battle/core.asm（ダメージ計算、捕獲率、経験値）
   - data/types/type_matchups.asm（タイプ相性）
   - data/pokemon/base_stats/bulbasaur.asm（データ形式の確認）
   - data/moves/moves.asm（技データ形式の確認）

2. 解析結果を legacy/analysis/ に保存してください

3. specs/SPEC-RULES.md に従って、未作成の仕様書を順に作成してください

4. 各仕様書に対応するテストケースを生成してください（RED状態で可）

5. /spec-status で進捗を報告してください
```

### Phase 1: 一括実装指示

```
Phase 1 の実装を開始してください。

SDD-WORKFLOW.md のセクション3-1「実装の依存順序」に従って、
Layer 1 から順に実装してください。

各機能について：
1. 対応する仕様書（specs/）を読む
2. テスト（tests/）を確認する
3. 実装する
4. テストを実行して GREEN を確認する
5. コミットする

全ての Layer の実装が完了したら /check-gate 1 で Gate 1 を確認してください。
```

### 個別機能の詳細指示

```
SPEC-BATTLE-001（ダメージ計算）を実装してください。

1. specs/battle/SPEC-BATTLE-001.md を読んでください
2. frontend/src/game/types/Battle.ts に DamageInput 型を定義してください
3. frontend/src/game/systems/BattleSystem.ts に calculateDamage 関数を実装してください
4. 仕様書セクション3-1の計算式に正確に従ってください
5. 特にセクション3-4のエッジケース（E-1〜E-6）を全て処理してください
6. tests/unit/battle/damage-calculation.test.ts を実行して GREEN を確認してください
7. tests/pokered-parity/damage-parity.test.ts も実行してください
```

---

## 5. 仕様書更新のフロー

実装中に仕様の不備や追加が見つかった場合：

```
1. 実装を一時停止する
2. /update-spec {仕様ID} "{更新理由}" で仕様書を更新する
3. 影響分析の結果を確認する
4. 必要に応じてテストケースも更新する
5. PdMに更新内容をレビューしてもらう
6. 承認後、実装を再開する
```

**重要: 仕様と実装の乖離を放置しない。仕様が正で、実装は仕様に従う。**

---

## 6. トラブルシューティング

| 状況 | 対応 |
|------|------|
| pokered の解析で関数の意味がわからない | pokered の Wiki (pret.github.io) を参照するか、周辺のコメントを広く読む |
| 受入基準の数値が pokered と合わない | エミュレータで実際にプレイして確認するか、PokéAPI のデータと照合する |
| テストが RED のままで良いのかわからない | Phase 0 では RED が正しい。実装は Phase 1 で行う |
| 仕様書の粒度がわからない | 1つの仕様書 = 1つの純粋関数 を目安にする |
| Phase 1 で仕様の不備が見つかった | /update-spec で仕様を先に直してからコードを修正する |
