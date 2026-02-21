#!/usr/bin/env python3
"""
SPEC-DATA-001: ポケモンデータ変換スクリプト
pokered data/pokemon/base_stats/*.asm → frontend/src/game/data/pokemon.json

Usage:
    python3 legacy/scripts/convert_pokemon.py
"""

import json
import re
from pathlib import Path

BASE = Path(__file__).parent.parent.parent

# pokered 出典
BASE_STATS_DIR = BASE / "legacy/pokered/data/pokemon/base_stats"

# 出力先
OUTPUT = BASE / "frontend/src/game/data/pokemon.json"

# タイプ定数 → 文字列マッピング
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

# DEX 定数 → 図鑑番号（pokedex_constants.asm から抽出）
DEX_ID = {
    "DEX_BULBASAUR": 1, "DEX_IVYSAUR": 2, "DEX_VENUSAUR": 3,
    "DEX_CHARMANDER": 4, "DEX_CHARMELEON": 5, "DEX_CHARIZARD": 6,
    "DEX_SQUIRTLE": 7, "DEX_WARTORTLE": 8, "DEX_BLASTOISE": 9,
    "DEX_CATERPIE": 10, "DEX_METAPOD": 11, "DEX_BUTTERFREE": 12,
    "DEX_WEEDLE": 13, "DEX_KAKUNA": 14, "DEX_BEEDRILL": 15,
    "DEX_PIDGEY": 16, "DEX_PIDGEOTTO": 17, "DEX_PIDGEOT": 18,
    "DEX_RATTATA": 19, "DEX_RATICATE": 20, "DEX_SPEAROW": 21,
    "DEX_FEAROW": 22, "DEX_EKANS": 23, "DEX_ARBOK": 24,
    "DEX_PIKACHU": 25, "DEX_RAICHU": 26, "DEX_SANDSHREW": 27,
    "DEX_SANDSLASH": 28, "DEX_NIDORAN_F": 29, "DEX_NIDORINA": 30,
    "DEX_NIDOQUEEN": 31, "DEX_NIDORAN_M": 32, "DEX_NIDORINO": 33,
    "DEX_NIDOKING": 34, "DEX_CLEFAIRY": 35, "DEX_CLEFABLE": 36,
    "DEX_VULPIX": 37, "DEX_NINETALES": 38, "DEX_JIGGLYPUFF": 39,
    "DEX_WIGGLYTUFF": 40, "DEX_ZUBAT": 41, "DEX_GOLBAT": 42,
    "DEX_ODDISH": 43, "DEX_GLOOM": 44, "DEX_VILEPLUME": 45,
    "DEX_PARAS": 46, "DEX_PARASECT": 47, "DEX_VENONAT": 48,
    "DEX_VENOMOTH": 49, "DEX_DIGLETT": 50, "DEX_DUGTRIO": 51,
    "DEX_MEOWTH": 52, "DEX_PERSIAN": 53, "DEX_PSYDUCK": 54,
    "DEX_GOLDUCK": 55, "DEX_MANKEY": 56, "DEX_PRIMEAPE": 57,
    "DEX_GROWLITHE": 58, "DEX_ARCANINE": 59, "DEX_POLIWAG": 60,
    "DEX_POLIWHIRL": 61, "DEX_POLIWRATH": 62, "DEX_ABRA": 63,
    "DEX_KADABRA": 64, "DEX_ALAKAZAM": 65, "DEX_MACHOP": 66,
    "DEX_MACHOKE": 67, "DEX_MACHAMP": 68, "DEX_BELLSPROUT": 69,
    "DEX_WEEPINBELL": 70, "DEX_VICTREEBEL": 71, "DEX_TENTACOOL": 72,
    "DEX_TENTACRUEL": 73, "DEX_GEODUDE": 74, "DEX_GRAVELER": 75,
    "DEX_GOLEM": 76, "DEX_PONYTA": 77, "DEX_RAPIDASH": 78,
    "DEX_SLOWPOKE": 79, "DEX_SLOWBRO": 80, "DEX_MAGNEMITE": 81,
    "DEX_MAGNETON": 82, "DEX_FARFETCHD": 83, "DEX_DODUO": 84,
    "DEX_DODRIO": 85, "DEX_SEEL": 86, "DEX_DEWGONG": 87,
    "DEX_GRIMER": 88, "DEX_MUK": 89, "DEX_SHELLDER": 90,
    "DEX_CLOYSTER": 91, "DEX_GASTLY": 92, "DEX_HAUNTER": 93,
    "DEX_GENGAR": 94, "DEX_ONIX": 95, "DEX_DROWZEE": 96,
    "DEX_HYPNO": 97, "DEX_KRABBY": 98, "DEX_KINGLER": 99,
    "DEX_VOLTORB": 100, "DEX_ELECTRODE": 101, "DEX_EXEGGCUTE": 102,
    "DEX_EXEGGUTOR": 103, "DEX_CUBONE": 104, "DEX_MAROWAK": 105,
    "DEX_HITMONLEE": 106, "DEX_HITMONCHAN": 107, "DEX_LICKITUNG": 108,
    "DEX_KOFFING": 109, "DEX_WEEZING": 110, "DEX_RHYHORN": 111,
    "DEX_RHYDON": 112, "DEX_CHANSEY": 113, "DEX_TANGELA": 114,
    "DEX_KANGASKHAN": 115, "DEX_HORSEA": 116, "DEX_SEADRA": 117,
    "DEX_GOLDEEN": 118, "DEX_SEAKING": 119, "DEX_STARYU": 120,
    "DEX_STARMIE": 121, "DEX_MR_MIME": 122, "DEX_SCYTHER": 123,
    "DEX_JYNX": 124, "DEX_ELECTABUZZ": 125, "DEX_MAGMAR": 126,
    "DEX_PINSIR": 127, "DEX_TAUROS": 128, "DEX_MAGIKARP": 129,
    "DEX_GYARADOS": 130, "DEX_LAPRAS": 131, "DEX_DITTO": 132,
    "DEX_EEVEE": 133, "DEX_VAPOREON": 134, "DEX_JOLTEON": 135,
    "DEX_FLAREON": 136, "DEX_PORYGON": 137, "DEX_OMANYTE": 138,
    "DEX_OMASTAR": 139, "DEX_KABUTO": 140, "DEX_KABUTOPS": 141,
    "DEX_AERODACTYL": 142, "DEX_SNORLAX": 143, "DEX_ARTICUNO": 144,
    "DEX_ZAPDOS": 145, "DEX_MOLTRES": 146, "DEX_DRATINI": 147,
    "DEX_DRAGONAIR": 148, "DEX_DRAGONITE": 149, "DEX_MEWTWO": 150,
    "DEX_MEW": 151,
}

# 図鑑番号 → 日本語名
NAME_JA = {
    1: "フシギダネ", 2: "フシギソウ", 3: "フシギバナ",
    4: "ヒトカゲ", 5: "リザード", 6: "リザードン",
    7: "ゼニガメ", 8: "カメール", 9: "カメックス",
    10: "キャタピー", 11: "トランセル", 12: "バタフリー",
    13: "ビードル", 14: "コクーン", 15: "スピアー",
    16: "ポッポ", 17: "ピジョン", 18: "ピジョット",
    19: "コラッタ", 20: "ラッタ",
    21: "オニスズメ", 22: "オニドリル",
    23: "アーボ", 24: "アーボック",
    25: "ピカチュウ", 26: "ライチュウ",
    27: "サンド", 28: "サンドパン",
    29: "ニドラン♀", 30: "ニドリーナ", 31: "ニドクイン",
    32: "ニドラン♂", 33: "ニドリーノ", 34: "ニドキング",
    35: "ピッピ", 36: "ピクシー",
    37: "ロコン", 38: "キュウコン",
    39: "プリン", 40: "プクリン",
    41: "ズバット", 42: "ゴルバット",
    43: "ナゾノクサ", 44: "クサイハナ", 45: "ラフレシア",
    46: "パラス", 47: "パラセクト",
    48: "コンパン", 49: "モルフォン",
    50: "ディグダ", 51: "ダグトリオ",
    52: "ニャース", 53: "ペルシアン",
    54: "コダック", 55: "ゴルダック",
    56: "マンキー", 57: "オコリザル",
    58: "ガーディ", 59: "ウインディ",
    60: "ニョロモ", 61: "ニョロゾ", 62: "ニョロボン",
    63: "ケーシィ", 64: "ユンゲラー", 65: "フーディン",
    66: "ワンリキー", 67: "ゴーリキー", 68: "カイリキー",
    69: "マダツボミ", 70: "ウツドン", 71: "ウツボット",
    72: "メノクラゲ", 73: "ドククラゲ",
    74: "イシツブテ", 75: "ゴローン", 76: "ゴローニャ",
    77: "ポニータ", 78: "ギャロップ",
    79: "ヤドン", 80: "ヤドラン",
    81: "コイル", 82: "レアコイル",
    83: "カモネギ",
    84: "ドードー", 85: "ドードリオ",
    86: "パウワウ", 87: "ジュゴン",
    88: "ベトベター", 89: "ベトベトン",
    90: "シェルダー", 91: "パルシェン",
    92: "ゴース", 93: "ゴースト", 94: "ゲンガー",
    95: "イワーク",
    96: "スリープ", 97: "スリーパー",
    98: "クラブ", 99: "キングラー",
    100: "ビリリダマ", 101: "マルマイン",
    102: "タマタマ", 103: "ナッシー",
    104: "カラカラ", 105: "ガラガラ",
    106: "サワムラー", 107: "エビワラー",
    108: "ベロリンガ",
    109: "ドガース", 110: "マタドガス",
    111: "サイホーン", 112: "サイドン",
    113: "ラッキー",
    114: "モンジャラ",
    115: "ガルーラ",
    116: "タッツー", 117: "シードラ",
    118: "トサキント", 119: "アズマオウ",
    120: "ヒトデマン", 121: "スターミー",
    122: "バリヤード",
    123: "ストライク",
    124: "ルージュラ",
    125: "エレブー",
    126: "ブーバー",
    127: "カイロス",
    128: "ケンタロス",
    129: "コイキング", 130: "ギャラドス",
    131: "ラプラス",
    132: "メタモン",
    133: "イーブイ", 134: "シャワーズ", 135: "サンダース", 136: "ブースター",
    137: "ポリゴン",
    138: "オムナイト", 139: "オムスター",
    140: "カブト", 141: "カブトプス",
    142: "プテラ",
    143: "カビゴン",
    144: "フリーザー", 145: "サンダー", 146: "ファイヤー",
    147: "ミニリュウ", 148: "ハクリュー", 149: "カイリュー",
    150: "ミュウツー",
    151: "ミュウ",
}


def parse_base_stats(filepath: Path) -> dict | None:
    text = filepath.read_text(encoding="utf-8")
    lines = text.splitlines()

    # DEX ID
    dex_const = None
    for line in lines:
        m = re.search(r"db\s+(DEX_\w+)\s*;", line)
        if m:
            dex_const = m.group(1)
            break
    if not dex_const or dex_const not in DEX_ID:
        return None

    pokedex_id = DEX_ID[dex_const]

    # 種族値: hp atk def spd spc
    stats_match = None
    for line in lines:
        m = re.search(r"db\s+(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)\s*$", line)
        if m:
            stats_match = m
            break
    if not stats_match:
        return None

    hp, atk, def_, spd, spc = [int(stats_match.group(i)) for i in range(1, 6)]

    # タイプ: 1行で "db TYPE1, TYPE2" or "db TYPE1, TYPE1"
    types = []
    for line in lines:
        m = re.search(r"db\s+(\w+),\s+(\w+)\s*;\s*type", line)
        if m:
            t1, t2 = m.group(1), m.group(2)
            if t1 in TYPE_MAP:
                types.append(TYPE_MAP[t1])
            if t2 in TYPE_MAP and TYPE_MAP[t2] != types[0]:
                types.append(TYPE_MAP[t2])
            break
    if not types:
        return None

    # 捕獲率
    catch_rate = None
    for line in lines:
        m = re.search(r"db\s+(\d+)\s*;\s*catch rate", line)
        if m:
            catch_rate = int(m.group(1))
            break

    # 基礎経験値
    base_exp = None
    for line in lines:
        m = re.search(r"db\s+(\d+)\s*;\s*base exp", line)
        if m:
            base_exp = int(m.group(1))
            break

    if catch_rate is None or base_exp is None:
        return None

    name = filepath.stem  # ファイル名がそのまま英語名

    return {
        "id": pokedex_id,
        "name": name,
        "nameJa": NAME_JA.get(pokedex_id, name),
        "types": types,
        "baseStats": {
            "hp": hp,
            "attack": atk,
            "defense": def_,
            "speed": spd,
            "special": spc,
        },
        "catchRate": catch_rate,
        "baseExp": base_exp,
    }


def main():
    pokemon_list = []
    errors = []

    for asm_file in sorted(BASE_STATS_DIR.glob("*.asm")):
        entry = parse_base_stats(asm_file)
        if entry:
            pokemon_list.append(entry)
        else:
            errors.append(asm_file.name)

    if errors:
        print(f"WARNING: Could not parse {len(errors)} files: {errors}")

    # 図鑑番号でソート
    pokemon_list.sort(key=lambda p: p["id"])

    OUTPUT.write_text(json.dumps(pokemon_list, ensure_ascii=False, indent=2) + "\n")
    print(f"Generated {OUTPUT} ({len(pokemon_list)} entries)")

    # 検証
    assert len(pokemon_list) == 151, f"Expected 151, got {len(pokemon_list)}"
    bulbasaur = next(p for p in pokemon_list if p["id"] == 1)
    assert bulbasaur["baseStats"]["hp"] == 45, f"Bulbasaur HP mismatch"
    assert bulbasaur["baseStats"]["attack"] == 49
    mewtwo = next(p for p in pokemon_list if p["id"] == 150)
    assert mewtwo["baseStats"]["hp"] == 106
    print("All assertions passed!")


if __name__ == "__main__":
    main()
