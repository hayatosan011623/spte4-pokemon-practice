# /check-gate — 承認ゲートの条件確認

## 使い方
```
/check-gate <gate番号>
```

## 例
```
/check-gate 0
/check-gate 1
```

## 動作

指定されたゲートの通過条件を確認し、現在の達成状況をレポートする。

### Gate 0（Phase 0 → Phase 1 への移行条件）

```
Gate 0 チェックリスト:

仕様書:
- [ ] SPEC-BATTLE-001（ダメージ計算）: ステータスが APPROVED 以上
- [ ] SPEC-BATTLE-002（タイプ相性）: ステータスが APPROVED 以上
- [ ] SPEC-BATTLE-003（捕獲率）: ステータスが APPROVED 以上
- [ ] SPEC-BATTLE-004（経験値）: ステータスが APPROVED 以上
- [ ] SPEC-FIELD-001（エンカウント）: ステータスが APPROVED 以上
- [ ] SPEC-FIELD-002（マップ遷移）: ステータスが APPROVED 以上
- [ ] SPEC-DATA-001（ポケモンデータ）: ステータスが APPROVED 以上
- [ ] SPEC-DATA-002（技データ）: ステータスが APPROVED 以上

データ:
- [ ] pokemon.json が存在し、151件のデータを含む
- [ ] moves.json が存在する
- [ ] type-chart.json が存在する

テスト:
- [ ] tests/ 配下のテストファイルが合計30件以上のテストケースを含む
- [ ] テストは RED（実装未着手なのでFail）で正しい
```

### Gate 1（Phase 1 → Phase 2 への移行条件）

```
Gate 1 チェックリスト:

機能:
- [ ] マサラタウンからニビシティまで歩ける
- [ ] 草むらでエンカウントが発生する
- [ ] 野生ポケモンとバトルできる
- [ ] タケシと戦って勝利できる
- [ ] セーブ/ロードが動作する

品質:
- [ ] 現新テスト Pass率 95%以上
- [ ] 単体テスト カバレッジ 90%以上
- [ ] E2Eテスト 全件Pass
- [ ] CI パイプラインが動作している
```

## 出力

各条件の達成状況を ✅ / ❌ で表示し、未達成項目への対応指示を出力する。
