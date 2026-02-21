# /spec-status — 全仕様書のステータス一覧

## 使い方
```
/spec-status
/spec-status SPEC-BATTLE-001
```

## 動作

### 引数なしの場合
`specs/` 配下の全仕様書を走査し、メタ情報のステータスを一覧表示する。

出力例:
```
仕様書ステータス一覧（2025-XX-XX 現在）

Phase 0 必須:
  ✅ SPEC-BATTLE-001  ダメージ計算      APPROVED    tests: 12件
  ✅ SPEC-BATTLE-002  タイプ相性        APPROVED    tests: 8件
  🔄 SPEC-BATTLE-003  捕獲率計算       REVIEW      tests: 0件
  📝 SPEC-BATTLE-004  経験値           DRAFT       tests: 0件
  📝 SPEC-FIELD-001   エンカウント      DRAFT       tests: 0件
  ❌ SPEC-FIELD-002   マップ遷移        —           tests: 0件
  ✅ SPEC-DATA-001    ポケモンデータ    APPROVED    tests: 6件
  📝 SPEC-DATA-002    技データ          DRAFT       tests: 0件

Phase 0 任意:
  ❌ SPEC-DATA-003    トレーナーデータ   —           tests: 0件

Phase 2:
  ❌ SPEC-BATTLE-005  急所判定          —           tests: 0件

進捗: 3/8 APPROVED (37.5%)
Gate 0 通過: ❌（APPROVED 8件必要）
```

### 仕様IDを指定した場合
その仕様の詳細情報（メタ情報、受入基準の達成状況、関連テスト一覧）を表示する。
