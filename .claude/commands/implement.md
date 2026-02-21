# /implement — 仕様書に従って実装する

## 使い方
```
/implement <仕様ID>
```

## 例
```
/implement SPEC-BATTLE-001
/implement SPEC-DATA-001
```

## 前提条件

- 対象の仕様書のステータスが `APPROVED` であること
- テストコードが既に存在すること（`/create-test` で生成済み）
- テストが RED（Fail）の状態であること

## 動作

1. 仕様書を読み込み、計算式・入出力・特殊条件を確認する
2. テストファイルを読み込み、期待値を確認する
3. 仕様書セクション6「実装先」に記載されたファイルに実装を記述する
4. テストを実行して GREEN になることを確認する
5. 全テスト Pass を確認後、コミットする

## 実装ルール

- **純粋関数**: systems/ 配下のロジックは副作用なしの純粋関数で実装する
- **データ駆動**: ゲームデータはJSONから読み込む。コード内にハードコードしない
- **型安全**: any 禁止。全ての入出力に型定義を付ける
- **コメント**: 仕様IDを関数のJSDocに記載する

```typescript
/**
 * ダメージ計算（Gen1準拠）
 * @spec SPEC-BATTLE-001
 * @see legacy/pokered/engine/battle/core.asm — CalculateDamage
 */
export function calculateDamage(input: DamageInput): number {
  // ...
}
```

## コミット

```bash
git add -A
git commit -m "feat({category}): implement {feature} (SPEC-{CATEGORY}-{NNN})"
```

## 出力後のアクション

1. 仕様書のステータスを `IMPLEMENTED` に更新する
2. PR を作成する:
   ```
   gh pr create --title "SPEC-{CATEGORY}-{NNN}: {feature}" --body "Closes #{issue_number}"
   ```
