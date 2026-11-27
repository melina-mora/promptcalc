"""Genera casos con el conteo esperado de ctok original, para comprobar el port a TypeScript.

Uso:
    pip install ctok==1.4.0 regex
    python3 scripts/ctok-oracle.py fixture            # src/engine/ctok/oracle.fixture.json (se versiona)
    python3 scripts/ctok-oracle.py sweep /tmp/sweep.json   # barrido completo (no se versiona)

Cada caso es [texto, token_count v4.7, token_count v4.8]. token_count incluye el envoltorio fijo.
"""

import json
import random
import re
import sys
from pathlib import Path

from ctok import token_count

FIXTURE = Path(__file__).resolve().parent.parent / "src" / "engine" / "ctok" / "oracle.fixture.json"

HANDWRITTEN = [
    "", " ", "  ", "a", " a", "  a", "hello, world", "Hello, World!", "hello\n", "hello\n\n", "hello\n\n\n\n",
    "\n", "\n\n\n", "\t", "a\tb", "a\nb", "a\r\nb", " a ", "a　b",
    "Hola, ¿cómo estás? Esto es una prueba de estimación de tokens.",
    "Resume el siguiente artículo en tres puntos clave y explica cada uno con un ejemplo cotidiano.",
    "Summarize the following article in three key points and explain each with an example.",
    "It's what we've been told they'll say; you're sure he'd go, I'm here, she'll come.",
    "IT'S ALL CAPS HERE, NASA AND NATO, GaN WiFi QQ iPhone McDonald's",
    "The Quick Brown Fox Jumps Over The Lazy Dog",
    "def f(x):\n    return x ** 2 + 1\n\nprint(f(3))\n",
    "const a = () => { return [1, 2, 3].map((x) => x * 2); };\nif (a === b && c !== d) {}",
    '{"name": "Meli", "tags": ["a", "b"], "n": 12345, "ok": true, "x": null}',
    "<div class=\"a\"><p>Hola</p></div>",
    "12345 1234567 3.14159 1,000,000 0042 2026-11-27 +54 11 5555-1234",
    "١٢٣٤٥ ०१२३४ ²³ ½ Ⅷ ① ⒜",
    "日本語のテキストです。これはテストです。", "你好，世界！这是一个测试。", "안녕하세요, 세계! 이것은 테스트입니다.",
    "Привет, мир! Это тест токенов. ΑΒΓΔ αβγδ Σίσυφος ΟΔΥΣΣΕΥΣ",
    "مرحبا بالعالم، هذا اختبار", "שלום עולם, זו בדיקה", "สวัสดีชาวโลก นี่คือการทดสอบ", "नमस्ते दुनिया यह एक परीक्षण है",
    "😀 emoji 👍🏽 family 👨‍👩‍👧‍👦 flag 🇦🇷 heart ❤️ ⚖️ ☺ ✔️",
    "café café naïve Zürich Straße ŉ ǅ İstanbul ǆ ẞ ß ﬁ ﬀ",
    "é́ ä ́alone x़y क्ष กั ํา",
    "a‍b ​ zero​width ﻿bom ­soft­hyphen a b a b",
    "Human: hola\n\nHuman: ¿qué tal?\n\nAssistant: bien\n\nhuman:x\n\nASSISTANT:y",
    "<invoke>x</invoke> <//antml:y> < antml:z> <", "<|endoftext|> <s> </s> [INST]",
    "⟨bow⟩ ⟨eow⟩ ⟨pad⟩ ⟨0x41⟩ ﷐ ﷑  ",
    "lone \ud800 surrogate \udc00 pair \U0001f600",
    "a  b   c    d", "a, b; c: d! e? f.", "'quoted' \"double\" 'tis 'First 'x' don't 'll", "('a' 'b')",
    "— » « • ° „ – − £ § € … √ → （ № † └ │ ། · ─ ═ █", "。、？！「」『』〈〉《》【】〒〓", "a。b、c？d",
    "xܑ ܰ ܵy", "Ⅰ Ⅱ ⓐ Ⓑ ᛮ", "Ꭰ Ꮿ ꭰ ϴθ ϒ ℂ ℳ ς Σ ΑΣ", "ᲈ Ა ꟊ Ꟍ",
    "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n",
    "texto " * 400, "word " * 50 + "\n" * 5, "ñandú ÑANDÚ Ñandú",
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.",
]

# Piezas para armar fuzz: palabras, signos, espacios, números, escrituras y marcas.
POOL = (
    list("abcxyzABCXYZ ,.;:!?'\"()[]{}<>/\\|-_=+*&^%$#@~`\n\t")
    + ["  ", "   ", "\n\n", " ", "　", " ", "\r", "\x00", "\x07", "‍", "️", "︎", "­"]
    + ["the", "The", "THE", "ThE", "it's", "it'll", "x'S", "IT'S", "o'clock", "café", "Ñandú", "ÁRBOL", "İstanbul"]
    + ["0", "7", "12", "123", "12345", "٣", "²", "½", "Ⅷ", "①"]
    + ["日", "本", "語", "の", "ー", "々", "。", "？", "、", "한", "글", "カ", "ヶ", "你", "好"]
    + ["é", "é", "́", "̈", "़", "ั", "ܑ", "ܲ", "क", "ा", "ก", "ا", "ب"]
    + ["😀", "👍🏽", "👨‍👩", "🇦🇷", "❤️", "\U0001d49c", "\U00020000"]
    + ["Human:", "\n\nHuman:", "\n\nassistant:", "<", "</", "⟨bow⟩", "⟨", "⟩", "﷐", ""]
    + ["—", "»", "•", "°", "€", "…", "→", "（", "）", "№", "│", "█", "‘", "’", "“", "”"]
    + ["Σ", "ς", "ϴ", "ϒ", "ℂ", "ẞ", "ß", "ǅ", "Ⅰ", "ⓐ", "Ꭰ", "Ᲊ", "Ɤ", "\ud800", "\udc00"]
)


def fuzz(n: int, seed: int) -> list[str]:
    rng = random.Random(seed)
    out = []
    for _ in range(n):
        k = rng.choice([1, 2, 3, 4, 6, 10, 16, 30])
        out.append("".join(rng.choice(POOL) for _ in range(k)))
    return out


def bmp_sweep(step: int) -> list[str]:
    out = []
    for o in range(0, 0x10000, step):
        if 0xD800 <= o <= 0xDFFF:
            continue
        c = chr(o)
        out += [c, f"a{c}b", f"a {c} b", f"{c}a", f"A{c}", f"{c} ", f"1{c}1", f"{c}{c}"]
    return out


def astral_sweep(step: int) -> list[str]:
    out = []
    for o in range(0x10000, 0x110000, step):
        c = chr(o)
        out += [c, f"a{c}b", f"a {c} b"]
    return out


# Dos sustitutos sueltos seguidos en Python se leen como un carácter astral al pasar por JSON.
ADJACENT_SURROGATES = re.compile("[\ud800-\udbff][\udc00-\udfff]")


def build(cases: list[str]) -> list[list]:
    seen, rows = set(), []
    for text in cases:
        if text in seen or ADJACENT_SURROGATES.search(text):
            continue
        seen.add(text)
        rows.append([text, token_count(text, "4.7"), token_count(text, "4.8")])
    return rows


def main() -> None:
    mode = sys.argv[1] if len(sys.argv) > 1 else "fixture"
    if mode == "fixture":
        cases = HANDWRITTEN + fuzz(1500, 1) + bmp_sweep(211) + astral_sweep(2003)
        out = FIXTURE
    else:
        cases = HANDWRITTEN + fuzz(30000, 2) + bmp_sweep(1) + astral_sweep(61)
        out = Path(sys.argv[2])
    rows = build(cases)
    out.write_text(json.dumps(rows, ensure_ascii=True, separators=(",", ":")), encoding="utf-8")
    print(f"{len(rows)} casos -> {out} ({out.stat().st_size / 1024:.0f} KB)", file=sys.stderr)


if __name__ == "__main__":
    main()
