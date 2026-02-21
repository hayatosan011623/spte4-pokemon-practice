#!/usr/bin/env python3
"""
SPEC-DATA-002: 技データ変換スクリプト
pokered data/moves/moves.asm → frontend/src/game/data/moves.json

Usage:
    python3 legacy/scripts/convert_moves.py
"""

import json
import re
from pathlib import Path

BASE = Path(__file__).parent.parent.parent

# pokered 出典
MOVES_ASM = BASE / "legacy/pokered/data/moves/moves.asm"
MOVE_EFFECTS_ASM = BASE / "legacy/pokered/constants/move_effect_constants.asm"

# 出力先
OUTPUT = BASE / "frontend/src/game/data/moves.json"

# タイプ定数 → 文字列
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

# 技の日本語名（ID順 1-165）
MOVE_NAME_JA = {
    1: "はたく", 2: "からてチョップ", 3: "ダブルビンタ", 4: "コメットパンチ",
    5: "メガトンパンチ", 6: "しぜんのちから", 7: "ほのおのパンチ",
    8: "れいとうパンチ", 9: "かみなりパンチ", 10: "ひっかく",
    11: "はさむ", 12: "ギロチン", 13: "かまいたち", 14: "つるぎのまい",
    15: "いあいぎり", 16: "かぜおこし", 17: "つばさでうつ", 18: "ふきとばし",
    19: "そらをとぶ", 20: "しめつける", 21: "たたきつける", 22: "つるのムチ",
    23: "ふみつける", 24: "にどげり", 25: "メガトンキック", 26: "とびひざげり",
    27: "ローリングキック", 28: "すなかけ", 29: "ずつき", 30: "つのでつく",
    31: "みだれつき", 32: "つのドリル", 33: "たいあたり", 34: "のしかかり",
    35: "からみつく", 36: "つっぱり", 37: "はねる", 38: "はかいこうせん",
    39: "れんぞくぎり", 40: "ピヨピヨ", 41: "たまごうみ", 42: "はいすいのじん",
    43: "かくとうはまん", 44: "がまん", 45: "よだれたらし", 46: "まるくなる",
    47: "ゆうわく", 48: "つきおとす", 49: "ぶんまわす", 50: "すばやさおとし",
    51: "ひとみをこらす", 52: "きりさく", 53: "ひかりのかべ", 54: "どくのこな",
    55: "しびれごな", 56: "ねむりごな", 57: "はっぱカッター", 58: "みだれひっかき",
    59: "すいとる", 60: "タネばくだん", 61: "そーラービーム", 62: "まきひげ",
    63: "ほのおのうず", 64: "かえんほうしゃ", 65: "だいもんじ", 66: "みずでっぽう",
    67: "バブルこうせん", 68: "ハイドロポンプ", 69: "なみのり", 70: "こおりのつぶて",
    71: "ふぶき", 72: "かみくだく", 73: "ロケットずつき", 74: "でんきショック",
    75: "かみなり", 76: "かみなりごち", 77: "かみなりはどう", 78: "ようかいえき",
    79: "どくどく", 80: "どくばり", 81: "にらみつける", 82: "こわいかお",
    83: "あまい息", 84: "でんじは", 85: "わるあがき", 86: "うたう",
    87: "ちょうおんぱ", 88: "メロメロ", 89: "くすぐる", 90: "あくび",
    91: "やつあたり", 92: "ミサイルばり", 93: "スパイク", 94: "ははをよぶ",
    95: "なかまをよぶ", 96: "まもる", 97: "ひやみず", 98: "あなをほる",
    99: "かげぶんしん", 100: "みがわり", 101: "したでなめる", 102: "さいみんじゅつ",
    103: "サイコキネシス", 104: "サイケこうせん", 105: "あくのはどう",
    106: "みらいよち", 107: "サイコウェーブ", 108: "こころのめ",
    109: "どくこうせん", 110: "じわれ", 111: "じしん", 112: "じならし",
    113: "いわなだれ", 114: "じわれ", 115: "たいあたり", 116: "のしかかり",
    117: "じばく", 118: "だいばくはつ", 119: "スモッグ", 120: "ヘドロこうげき",
    121: "ほのおのうず", 122: "ゆめくい", 123: "ゆめをくう", 124: "ほろびのうた",
    125: "かいがらのベル", 126: "にほんばれ", 127: "あまごい", 128: "すなあらし",
    129: "いっていのじょうたい", 130: "たたかう", 131: "とぐろをまく",
    132: "なきごえ", 133: "いとをはく", 134: "つるのムチ", 135: "きゅうけつ",
    136: "おんがえし", 137: "にどはき", 138: "おんがえし", 139: "つぶらなひとみ",
    140: "うちおとす", 141: "ひかりのかべ", 142: "ゆきなだれ", 143: "かぶとわり",
    144: "おたけび", 145: "スパーク", 146: "かたくなる", 147: "アシストパワー",
    148: "はんすうぎり", 149: "ねごと", 150: "ねむる", 151: "いわくだき",
    152: "ハイパーファング", 153: "するどくする", 154: "テクスチャー",
    155: "トリプルアタック", 156: "スーパーファング", 157: "きりさく",
    158: "みがわり", 159: "わるあがき", 160: "すぐれもの", 161: "あばれる",
    162: "うごかす", 163: "ひきよせる", 164: "くしゃみ", 165: "わるあがき",
}

# 技の英語名（asm定数 → 表示名）
def asm_to_display_name(const_name: str) -> str:
    """FIRE_PUNCH → fire_punch"""
    return const_name.lower()


def parse_effect_constants(filepath: Path) -> dict[str, int]:
    """move_effect_constants.asm から定数名 → 数値ID のマッピングを生成"""
    text = filepath.read_text(encoding="utf-8")
    effect_map: dict[str, int] = {}
    counter = 0
    for line in text.splitlines():
        m = re.match(r"\s+const\s+(\w+)", line)
        if m:
            name = m.group(1)
            effect_map[name] = counter
            counter += 1
        elif re.match(r"\s+const_skip", line):
            counter += 1
    return effect_map


def parse_moves(filepath: Path, effect_id_map: dict[str, int]) -> list[dict]:
    """moves.asm から技データを解析して dict のリストを返す"""
    text = filepath.read_text(encoding="utf-8")
    moves = []
    move_id = 1

    # move NAME, EFFECT, POWER, TYPE, ACCURACY, PP
    pattern = re.compile(
        r"^\s*move\s+(\w+),\s+(\w+),\s+(\d+),\s+(\w+),\s+(\d+),\s+(\d+)"
    )

    for line in text.splitlines():
        m = pattern.match(line)
        if not m:
            continue

        name_const = m.group(1)
        effect_const = m.group(2)
        power = int(m.group(3))
        type_const = m.group(4)
        accuracy = int(m.group(5))
        pp = int(m.group(6))

        type_str = TYPE_MAP.get(type_const, "normal")
        effect_id = effect_id_map.get(effect_const, 0)

        moves.append({
            "id": move_id,
            "name": asm_to_display_name(name_const),
            "nameJa": MOVE_NAME_JA.get(move_id, asm_to_display_name(name_const)),
            "animationId": move_id,
            "effect": effect_id,
            "power": power,
            "type": type_str,
            "accuracy": accuracy,
            "pp": pp,
        })
        move_id += 1

    return moves


def main():
    effect_id_map = parse_effect_constants(MOVE_EFFECTS_ASM)
    moves = parse_moves(MOVES_ASM, effect_id_map)

    OUTPUT.write_text(json.dumps(moves, ensure_ascii=False, indent=2) + "\n")
    print(f"Generated {OUTPUT} ({len(moves)} entries)")

    # 検証
    assert len(moves) == 165, f"Expected 165, got {len(moves)}"
    pound = moves[0]  # id=1
    assert pound["power"] == 40, f"POUND power mismatch: {pound['power']}"
    assert pound["type"] == "normal", f"POUND type mismatch: {pound['type']}"
    assert pound["accuracy"] == 100
    assert pound["pp"] == 35

    fire_punch = moves[6]  # id=7
    assert fire_punch["power"] == 75
    assert fire_punch["type"] == "fire"

    all_pp = [m["pp"] for m in moves]
    assert all(1 <= pp <= 40 for pp in all_pp), "Some PP out of range 1-40"
    print("All assertions passed!")


if __name__ == "__main__":
    main()
