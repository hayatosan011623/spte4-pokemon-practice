# /create-test — 仕様書からテストコードを生成する

## 使い方
```
/create-test <仕様ID>
```

## 例
```
/create-test SPEC-BATTLE-001
/create-test SPEC-DATA-001
```

## 前提条件

- 対象の仕様書（`specs/{category}/SPEC-{CATEGORY}-{NNN}.md`）が存在すること
- 仕様書のステータスが `DRAFT` 以上であること

## 動作

1. 指定された仕様書を読み込む
2. 受入基準（AC）を全て抽出する
3. 以下のテストファイルを生成する：

### 単体テスト
- パス: `frontend/tests/unit/{category}/{feature}.test.ts`
- 内容: 各ACに対応する test ケースを生成
- import先: 仕様書のセクション6「実装先」に記載されたファイル
- **この時点で実装は存在しないため、テストはRED（Fail）で正しい**

### 現新テスト（pokered突合）
- パス: `frontend/tests/pokered-parity/{feature}-parity.test.ts`
- 内容: pokered の正解データ（reference-data/）と突合するテスト
- 正解データが未準備の場合は、TODO コメントで「要：正解データ準備」と記載

## テスト命名規約

```typescript
describe('SPEC-BATTLE-001: ダメージ計算', () => {
  test('AC-1: Lv5ヒトカゲ(Atk52)のひっかく(P40) → ポッポ(Def35) = 11', () => {
    // ...
  });
  test('AC-2: STAB適用時に1.5倍（端数切捨て）', () => {
    // ...
  });
});
```

## 出力後のアクション

テスト作成後、以下を案内する：
1. テストを実行して RED であることを確認: `cd frontend && npm test`
2. 実装を開始する場合は `/implement {仕様ID}` を使用します
