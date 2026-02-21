#!/bin/bash
# =============================================================================
# spte4-pokemon-practice Git初期化 + GitHub作成スクリプト
#
# 前提: このスクリプトと同じディレクトリに全ファイルが配置済みであること
#
# 使い方:
#   cd spte4-pokemon-practice
#   chmod +x init-repo.sh
#   ./init-repo.sh
# =============================================================================

set -e

echo "🎮 Git初期化 + GitHub作成を開始します..."
echo ""

# 前提条件チェック
for cmd in git gh; do
  command -v $cmd >/dev/null 2>&1 || { echo "❌ ${cmd} が見つかりません"; exit 1; }
done
gh auth status >/dev/null 2>&1 || { echo "❌ gh auth login を先に実行してください"; exit 1; }
echo "✅ 前提条件OK"

# Git初期化
echo ""
echo "📦 Git 初期化..."
git init

# pokered サブモジュール追加
echo ""
echo "📥 pokered 取得中（少し時間がかかります）..."
git submodule add https://github.com/pret/pokered.git legacy/pokered

# 確認
if [ -f legacy/pokered/engine/battle/core.asm ]; then
  echo "✅ pokered 取得成功"
else
  echo "❌ pokered の取得に失敗しました"
  exit 1
fi

# 初回コミット
echo ""
echo "📦 初回コミット..."
git add -A
git commit -m "chore: initial project setup with SDD framework"

# GitHub リポジトリ作成
echo ""
echo "🚀 GitHub リポジトリ作成 + push..."
gh repo create spte4-pokemon-practice --public --source=. --push

echo ""
echo "============================================="
echo "🎉 完了！"
echo "============================================="
echo ""
echo "次のステップ:"
echo ""
echo "  claude"
echo ""
echo "Claude Code が起動したら、以下をコピペしてください:"
echo ""
echo '-------------------------------------------'
echo 'CLAUDE.md を読んでプロジェクト概要を理解してください。'
echo 'その後、SETUP.md のステップ2から順に実行してください。'
echo ''
echo '具体的には:'
echo '1. frontend/ を Next.js で初期化 (npx create-next-app)'
echo '2. phaser, vitest, playwright をインストール'
echo '3. package.json にテストスクリプトを追加'
echo '4. vitest.config.ts を作成'
echo '5. backend/ を FastAPI で初期化'
echo '6. 完了したらコミット: "chore: initialize frontend and backend"'
echo '-------------------------------------------'
