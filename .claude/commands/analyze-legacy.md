# /analyze-legacy — pokered のアセンブリを解析する

## 使い方
```
/analyze-legacy <pokered内のファイルパス> [関数名/ラベル名]
```

## 例
```
/analyze-legacy engine/battle/core.asm CalculateDamage
/analyze-legacy data/types/type_matchups.asm
/analyze-legacy data/pokemon/base_stats/bulbasaur.asm
```

## 動作

1. `legacy/pokered/{指定パス}` を読み込む
2. 指定された関数/ラベルが存在する場合、その周辺コードを抽出する
3. Z80アセンブリのコメントを読み解き、以下を日本語で出力する：
   - **目的**: この関数/データが何をするか
   - **入力**: どのメモリアドレス/レジスタから値を取るか
   - **処理**: ステップごとの処理内容
   - **出力**: 何が返されるか/何が変更されるか
   - **計算式**: 数式として表現できる場合はTypeScript擬似コードで記述
   - **定数/マジックナンバー**: 使われている固定値の意味
4. 結果を `legacy/analysis/` に Markdown で保存する

## 注意事項

- pokered のファイルは **読み取り専用**。絶対に変更しない
- 解析結果はあくまで「理解の助け」であり、仕様書そのものではない
- 仕様書を作成する場合は `/create-spec` を使用すること
