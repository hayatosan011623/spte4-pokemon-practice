#!/usr/bin/env python3
"""
SPEC-BATTLE-002: タイプ相性データ変換スクリプト
pokered data/types/type_matchups.asm → frontend/src/game/data/type-chart.json

Usage:
    python3 legacy/scripts/convert_type_chart.py
"""

import json
import re
from pathlib import Path

BASE = Path(__file__).parent.parent.parent

# pokered 出典
TYPE_MATCHUPS = BASE / "legacy/pokered/data/types/type_matchups.asm"

# 出力先
OUTPUT = BASE / "frontend/src/game/data/type-chart.json"

# Gen1 タイプ一覧
GEN1_TYPES = [
    "normal", "fire", "water", "electric", "grass",
    "ice", "fighting", "poison", "ground", "flying",
    "psychic", "bug", "rock", "ghost", "dragon",
]

# pokered 定数 → 文字列マッピング
TYPE_MAP = {
    "NORMAL": "normal",
    "FIRE": "fire",
    "WATER": "water",
    "ELECTRIC": "electric",
    "GRASS": "grass",
    "ICE": "ice",
    "FIGHTING": "fighting",
    "POISON": "poison",
    "GROUND": "ground",
    "FLYING": "flying",
    "PSYCHIC_TYPE": "psychic",
    "BUG": "bug",
    "ROCK": "rock",
    "GHOST": "ghost",
    "DRAGON": "dragon",
}

# 有効性定数 → 倍率
EFFECT_MAP = {
    "SUPER_EFFECTIVE": 2.0,
    "NOT_VERY_EFFECTIVE": 0.5,
    "NO_EFFECT": 0.0,
}


def main():
    text = TYPE_MATCHUPS.read_text(encoding="utf-8")

    # デフォルト: 全タイプ × 全タイプ = 1.0
    chart: dict[str, dict[str, float]] = {
        atk: {def_: 1.0 for def_ in GEN1_TYPES}
        for atk in GEN1_TYPES
    }

    entries = []
    for line in text.splitlines():
        # db ATTACKER, DEFENDER, EFFECTIVENESS 形式を解析
        m = re.search(
            r"db\s+(\w+),\s+(\w+),\s+(SUPER_EFFECTIVE|NOT_VERY_EFFECTIVE|NO_EFFECT)",
            line
        )
        if not m:
            continue

        atk_const = m.group(1)
        def_const = m.group(2)
        eff_const = m.group(3)

        atk_type = TYPE_MAP.get(atk_const)
        def_type = TYPE_MAP.get(def_const)
        multiplier = EFFECT_MAP[eff_const]

        if atk_type and def_type:
            chart[atk_type][def_type] = multiplier
            entries.append((atk_type, def_type, multiplier))

    print(f"Parsed {len(entries)} explicit entries from type_matchups.asm")

    OUTPUT.write_text(json.dumps(chart, ensure_ascii=False, indent=2) + "\n")
    print(f"Generated {OUTPUT} ({len(GEN1_TYPES)}×{len(GEN1_TYPES)} chart)")

    # 検証
    assert chart["water"]["fire"] == 2.0, "water→fire should be 2.0"
    assert chart["fire"]["water"] == 0.5, "fire→water should be 0.5"
    assert chart["normal"]["ghost"] == 0.0, "normal→ghost should be 0.0"
    assert chart["ghost"]["normal"] == 0.0, "ghost→normal Gen1 bug should be 0.0"
    assert chart["ghost"]["psychic"] == 0.0, "ghost→psychic Gen1 bug should be 0.0"
    print("All assertions passed!")
    print(f"Total pokered entries: {len(entries)} (non-default only)")


if __name__ == "__main__":
    main()
