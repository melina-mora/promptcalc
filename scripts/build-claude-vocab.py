"""Genera el vocabulario reducido de ctok que usa el control cruzado de Claude.

Fuente: ctok 1.4.0 (MIT, Sander Land), https://github.com/sanderland/ctok
Uso:    pip install ctok==1.4.0 regex && python3 scripts/build-claude-vocab.py

Solo conserva lo que necesita el conteo: las piezas ya interpretadas, los prefijos de bytes
y los escalares de cada familia. Se descartan los testigos de cada pieza (casi 1 MB).
"""

import json
import sys
import unicodedata

import regex
from pathlib import Path

from ctok import main as ctok_main

DATA = Path(__file__).resolve().parent.parent / "src" / "engine" / "ctok" / "data"
OUT = DATA / "claude-vocab-v4_7.json"
COMBINING_OUT = DATA / "combining.ts"
UNASSIGNED_OUT = DATA / "unassigned.ts"


def unassigned_ranges() -> list[tuple[int, int]]:
    """Rangos del BMP sin asignar (categoría Cn) en Unicode 15.1, como los ve ctok.

    Los navegadores traen versiones de Unicode distintas y más nuevas. Fijar esta tabla evita que el
    conteo dependa del navegador: los caracteres asignados después se tratan como ctok los trata.
    """
    ranges, start, prev = [], None, None
    for o in range(0x10000):
        is_cn = not 0xD800 <= o <= 0xDFFF and unicodedata.category(chr(o)) == "Cn"
        if is_cn:
            start = o if start is None else start
            prev = o
        elif start is not None:
            ranges.append((start, prev))
            start = None
    if start is not None:
        ranges.append((start, prev))
    return ranges


def newer_properties() -> tuple[list[int], list[int]]:
    """Caracteres sin asignar en Unicode 15.1 que el módulo regex ya reconoce como Alphabetic o Marca.

    ctok toma la categoría de unicodedata (15.1) pero Alphabetic y Marca de regex (más nuevo), y esa
    mezcla es la que se replica.
    """
    alpha, mark = regex.compile(r"\p{Alphabetic}"), regex.compile(r"\p{M}")
    a, m = [], []
    for o in range(0x10000):
        if 0xD800 <= o <= 0xDFFF or unicodedata.category(chr(o)) != "Cn":
            continue
        a += [o] if alpha.fullmatch(chr(o)) else []
        m += [o] if mark.fullmatch(chr(o)) else []
    return a, m


def combining_ranges() -> list[tuple[int, int]]:
    """Rangos del BMP con clase de combinación canónica distinta de cero.

    JavaScript no expone unicodedata.combining, así que se toma de Python (Unicode 15.1).
    """
    ranges, start, prev = [], None, None
    for o in range(0x10000):
        has_class = not 0xD800 <= o <= 0xDFFF and unicodedata.combining(chr(o)) != 0
        if has_class:
            start = o if start is None else start
            prev = o
        elif start is not None:
            ranges.append((start, prev))
            start = None
    if start is not None:
        ranges.append((start, prev))
    return ranges


def escape_specials(text: str) -> str:
    """Deja los glifos internos (no caracteres y uso privado) como escapes legibles."""
    out = []
    for ch in text:
        o = ord(ch)
        out.append(f"\\u{o:04x}" if 0xFDD0 <= o <= 0xFDEF or 0xE000 <= o <= 0xF8FF else ch)
    return "".join(out)


def main() -> None:
    families = {}
    for key in ("v4.7", "v4.8"):
        m = ctok_main._model(key)
        families[key] = {
            "messageOverhead": m.message_overhead,
            "foldQuotes": m.fold_quotes,
            "allcapsMin": m.allcaps_min,
            "frameBow": m.frame_bow,
            "turnMarkers": m.turn_markers,
        }
    # v4.7 y v4.8 comparten vocabulario: se verifica antes de guardarlo una sola vez.
    m47, m48 = ctok_main._model("v4.7"), ctok_main._model("v4.8")
    assert m47.vocab == m48.vocab and m47.bytes.tokens == m48.bytes.tokens

    doc = ctok_main._document("pieces_v4_7.json")
    prefixes = sorted(doc["tokens"]["bytes_fallback"])
    pieces = sorted(m48.vocab)

    body = {
        "source": "ctok 1.4.0 (MIT, Sander Land): https://github.com/sanderland/ctok",
        "families": families,
        "bytePrefixes": prefixes,
        "pieces": pieces,
    }
    text = json.dumps(body, ensure_ascii=False, separators=(",", ":"))
    text = escape_specials(text)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding="utf-8")
    ranges = combining_ranges()
    rows = ",\n".join(f"  [0x{a:04X}, 0x{b:04X}]" for a, b in ranges)
    COMBINING_OUT.write_text(
        "// Generado por scripts/build-claude-vocab.py. No editar a mano.\n"
        f"// Rangos del BMP con clase de combinación canónica distinta de cero (Unicode {unicodedata.unidata_version}).\n"
        f"export const COMBINING_RANGES: ReadonlyArray<readonly [number, number]> = [\n{rows},\n]\n",
        encoding="utf-8",
    )
    cn = unassigned_ranges()
    na, nm = newer_properties()
    cn_rows = ",\n".join(f"  [0x{a:04X}, 0x{b:04X}]" for a, b in cn)
    UNASSIGNED_OUT.write_text(
        "// Generado por scripts/build-claude-vocab.py. No editar a mano.\n"
        f"// Rangos del BMP sin asignar (Cn) en Unicode {unicodedata.unidata_version}, la versión que usa ctok.\n"
        f"export const UNASSIGNED_RANGES: ReadonlyArray<readonly [number, number]> = [\n{cn_rows},\n]\n"
        "\n// Sin asignar en 15.1, pero Alphabetic o Marca para el módulo regex que usa ctok.\n"
        f"export const NEWER_ALPHABETIC: ReadonlySet<number> = new Set([{', '.join(f'0x{o:04X}' for o in na)}])\n"
        f"export const NEWER_MARK: ReadonlySet<number> = new Set([{', '.join(f'0x{o:04X}' for o in nm)}])\n",
        encoding="utf-8",
    )
    print(f"{len(pieces)} piezas, {len(prefixes)} prefijos, {OUT.stat().st_size / 1024:.0f} KB", file=sys.stderr)


if __name__ == "__main__":
    main()
