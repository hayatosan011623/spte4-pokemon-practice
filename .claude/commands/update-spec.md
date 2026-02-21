# /update-spec — 既存の仕様書を更新する

## 使い方
```
/update-spec <仕様ID> <更新理由>
```

## 例
```
/update-spec SPEC-BATTLE-001 "急所ダメージの計算式を追記"
/update-spec SPEC-DATA-001 "ポケモンの画像パスフィールドを追加"
```

## 動作

1. 対象の仕様書を読み込む
2. 現在のステータスを確認する
3. ステータスを `REVISION` に変更する
4. 更新内容を反映する
5. 更新履歴（セクション7）に変更内容を追記する
6. **影響分析**: 以下を確認して出力する
   - この仕様に依存するテストファイル一覧
   - この仕様に依存する実装ファイル一覧
   - テスト/実装も更新が必要か判断
7. ステータスを `REVIEW` に変更する

## 影響分析の出力例

```
## 影響分析: SPEC-BATTLE-001 更新

### 影響を受けるテスト
- frontend/tests/unit/battle/damage-calculation.test.ts — 更新必要
- frontend/tests/pokered-parity/damage-parity.test.ts — 更新必要

### 影響を受ける実装
- frontend/src/game/systems/BattleSystem.ts — 更新必要

### 影響を受ける他の仕様
- SPEC-BATTLE-005（急所判定）— 確認推奨
```

## 注意

- IMPLEMENTED の仕様を更新する場合は、影響分析を必ず先に行う
- 関連するテスト・実装も同じPRで更新すること
