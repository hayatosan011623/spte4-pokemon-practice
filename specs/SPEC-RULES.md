# SPEC-RULES.md — 仕様書の作成・管理ルール

本ファイルは、このプロジェクトにおける全仕様書の書き方・命名規約・更新ルール・品質基準を定義する。Claude Code はこのルールに**必ず従う**こと。

---

## 1. 仕様書ID体系

### 命名規約

```
SPEC-{カテゴリ}-{3桁連番}

カテゴリ:
  BATTLE — バトルシステム（ダメージ計算、タイプ相性、捕獲等）
  FIELD  — フィールドシステム（エンカウント、マップ遷移、NPC等）
  DATA   — データ定義（ポケモン、技、トレーナー等のスキーマ）
  GEN2   — 金銀バージョンアップ固有（Phase 3以降）
```

### ファイル名規約

```
specs/{category}/SPEC-{CATEGORY}-{NNN}.md

例:
  specs/battle/SPEC-BATTLE-001.md   — ダメージ計算
  specs/battle/SPEC-BATTLE-002.md   — タイプ相性
  specs/field/SPEC-FIELD-001.md     — エンカウント判定
  specs/data/SPEC-DATA-001.md       — ポケモンデータスキーマ
```

---

## 2. 仕様書テンプレート

全ての仕様書は以下のテンプレートに従うこと。

```markdown
# SPEC-{CATEGORY}-{NNN}: {タイトル}

## メタ情報
| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-{CATEGORY}-{NNN} |
| ステータス | DRAFT / REVIEW / APPROVED / IMPLEMENTED |
| 作成日 | YYYY-MM-DD |
| 最終更新 | YYYY-MM-DD |
| Phase | 0 / 1 / 2 |
| 優先度 | MUST / SHOULD / COULD |
| 関連仕様 | SPEC-XXX-NNN, SPEC-YYY-NNN |

## 1. 概要
<!-- この仕様が何を定義するか、1-3行で -->

## 2. pokered 出典
<!-- 必須。変換元のファイル・関数・行番号 -->
| 項目 | 値 |
|------|-----|
| ファイル | `engine/battle/core.asm` |
| 関数/ラベル | `CalculateDamage` |
| 行番号（目安） | L.XXXX - L.YYYY |

### 原文抜粋（コメント付きアセンブリ）
```asm
; 該当するアセンブリコードの抜粋（コメント部分のみでも可）
```

## 3. 仕様内容

### 3-1. 計算式 / ロジック
<!-- TypeScript の擬似コードで表現 -->
```typescript
function xxxxx(input: XxxInput): XxxOutput {
  // pokered の計算式を TypeScript に変換
}
```

### 3-2. 入力
<!-- 入力パラメータの一覧と型・範囲 -->
| パラメータ | 型 | 範囲 | 説明 |
|-----------|-----|------|------|

### 3-3. 出力
<!-- 出力の型と範囲 -->

### 3-4. 特殊条件・エッジケース
<!-- 0除算回避、最低値保証、オーバーフロー等 -->

## 4. 受入基準（Acceptance Criteria）
<!-- 最低5つ。具体的な数値を含む -->

- **AC-1**: [具体的な入力] → [期待される出力]
- **AC-2**: ...
- **AC-3**: ...
- **AC-4**: [境界値テスト]
- **AC-5**: [異常系テスト]

## 5. テスト方針
<!-- どのテスト層（単体/現新/統計/E2E）で検証するか -->

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `tests/unit/battle/xxx.test.ts` | 計算式の正確性 |
| 現新 | `tests/pokered-parity/xxx-parity.test.ts` | pokered正解データとの突合 |

## 6. 実装先
<!-- 実装するファイルパス -->
| ファイル | 内容 |
|---------|------|
| `frontend/src/game/systems/Xxx.ts` | メインロジック |

## 7. 更新履歴
| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| YYYY-MM-DD | 初版作成 | Claude Code |
```

---

## 3. ステータス遷移

```
DRAFT → REVIEW → APPROVED → IMPLEMENTED
  ↑                           │
  └───── REVISION ←───────────┘
         （仕様変更が必要な場合）
```

| ステータス | 意味 | 次のアクション |
|-----------|------|-------------|
| DRAFT | 初稿作成済み | PdMがレビューする |
| REVIEW | レビュー中 | 指摘事項を修正する |
| APPROVED | 承認済み | テスト・実装に進む |
| IMPLEMENTED | 実装完了 | テストがGREENであることを確認 |
| REVISION | 仕様変更中 | 影響範囲を確認し、関連テストも更新する |

---

## 4. 仕様書の品質基準（レビューチェックリスト）

### 必須項目（全て満たさないと APPROVED にならない）

- [ ] **出典が明記**: pokered のファイル名・関数名が記載されている
- [ ] **計算式がTS擬似コード**: アセンブリではなく TypeScript で表現されている
- [ ] **受入基準が5つ以上**: 具体的な数値例を含む
- [ ] **境界値が考慮**: 最小値・最大値・ゼロ・最大レベル等
- [ ] **エッジケースが記載**: 0除算、オーバーフロー、タイプ無効等
- [ ] **テスト方針が記載**: どのテスト層で検証するか明記
- [ ] **実装先が記載**: 実装するファイルパスが明記

### 推奨項目

- [ ] エンタープライズ対応物との対比が記載されている
- [ ] Phase 2以降の拡張ポイントが記載されている
- [ ] 関連する他の仕様へのリンクがある
- [ ] Mermaid図（フロー図・状態遷移図等）がある

---

## 5. 仕様書の更新ルール

### 新規作成時

1. `specs/{category}/SPEC-{CATEGORY}-{NNN}.md` を作成
2. テンプレート（セクション2）に従って記述
3. ステータスを `DRAFT` に設定
4. GitHub Issue を起票し、仕様書へのリンクを含める
5. ブランチ `docs/SPEC-{CATEGORY}-{NNN}` で PR を作成

### 更新時

1. ステータスを `REVISION` に変更
2. 更新履歴に変更内容を追記
3. **影響範囲の確認**: 関連するテストケース・実装コードを特定
4. 関連するテストケースも同時に更新
5. PR のタイトルに `[SPEC UPDATE]` を含める

### 更新が禁止されるケース

- ステータスが `IMPLEMENTED` の仕様を APPROVED 以前に戻す場合は、
  影響分析ドキュメント（どのテスト・コードが壊れるか）を先に作成すること

---

## 6. 仕様書一覧（マスターリスト）

Phase 0 で作成すべき仕様書の一覧。このリストは Gate 0 のチェックに使用する。

| # | 仕様ID | タイトル | pokered 参照 | 優先度 | ステータス |
|---|--------|---------|-------------|--------|-----------|
| 1 | SPEC-BATTLE-001 | ダメージ計算 | engine/battle/core.asm | MUST | DRAFT |
| 2 | SPEC-BATTLE-002 | タイプ相性 | data/types/type_matchups.asm | MUST | DRAFT |
| 3 | SPEC-BATTLE-003 | 捕獲率計算 | engine/battle/core.asm | MUST | DRAFT |
| 4 | SPEC-BATTLE-004 | 経験値・レベルアップ | engine/battle/core.asm | MUST | DRAFT |
| 5 | SPEC-FIELD-001 | エンカウント判定 | engine/overworld/ | MUST | DRAFT |
| 6 | SPEC-FIELD-002 | マップ遷移 | data/maps/headers/ | MUST | DRAFT |
| 7 | SPEC-DATA-001 | ポケモンデータスキーマ | data/pokemon/base_stats/ | MUST | DRAFT |
| 8 | SPEC-DATA-002 | 技データスキーマ | data/moves/moves.asm | MUST | DRAFT |
| 9 | SPEC-API-001 | バックエンドAPI・DBスキーマ | — (新規設計) | MUST | DRAFT |
| 10 | SPEC-UI-001 | UIレンダリング・アセット | — (新規設計) | MUST | DRAFT |
| 11 | SPEC-DATA-003 | トレーナーデータスキーマ | data/trainers/parties.asm | SHOULD | DRAFT |
| 12 | SPEC-BATTLE-005 | 急所判定 | engine/battle/core.asm | Phase 2 | — |
| 13 | SPEC-BATTLE-006 | 素早さ行動順 | engine/battle/core.asm | Phase 2 | — |

---

## 7. Claude Code への指示テンプレート

### 新規仕様書の作成指示

```
pokered の {ファイルパス} にある {関数名/ラベル名} を解析して、
specs/{category}/SPEC-{CATEGORY}-{NNN}.md を作成してください。

SPEC-RULES.md のテンプレート（セクション2）に従ってください。
以下を必ず含めてください：
- pokered のアセンブリコード原文の引用
- TypeScript に変換した計算式
- 受入基準（AC）を5つ以上、具体的な数値例つき
- 境界値のテストケース
- テスト方針（どのテスト層で検証するか）
```

### 仕様書からテストケースの生成指示

```
specs/{category}/SPEC-{CATEGORY}-{NNN}.md の受入基準に基づいて、
テストコードを作成してください。

- 単体テスト: frontend/tests/unit/{category}/{feature}.test.ts
- 現新テスト: frontend/tests/pokered-parity/{feature}-parity.test.ts

テストは全て RED（Fail）の状態で正しいです（実装はまだ存在しません）。
describe に仕様ID、test に AC番号を含めてください。
```

### 仕様書からの実装指示

```
specs/{category}/SPEC-{CATEGORY}-{NNN}.md の仕様に従って実装してください。

1. まず仕様書を読み、計算式と受入基準を確認してください
2. 実装先（セクション6）に記載されたファイルに実装してください
3. 実装後、テストを実行してGREENになることを確認してください
4. 全テスト Pass を確認したら、コミットしてください

コミットメッセージ: feat({category}): implement {feature} (SPEC-{CATEGORY}-{NNN})
```
