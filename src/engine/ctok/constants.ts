// Port a TypeScript de ctok (MIT, Sander Land): https://github.com/sanderland/ctok
// Ver THIRD_PARTY_NOTICES.md. Constantes y tablas medidas contra count_tokens.

// Glifos internos: cada marcador estructural es un solo carácter dentro del flujo marcado.
export const BOW_G = '\ufdd0'
export const EOW_G = '\ufdd1'
export const SHIFT_G = '\ufdd3'
export const CAPS_G = '\ufdd4'
export const HUMAN_G = '\ufdd5'
export const ASSISTANT_G = '\ufdd6'

export const TURN_GLYPHS: ReadonlySet<string> = new Set([HUMAN_G, ASSISTANT_G])
export const MARKER_GLYPHS: ReadonlySet<string> = new Set([BOW_G, EOW_G, SHIFT_G, CAPS_G, HUMAN_G, ASSISTANT_G])

// Los glifos reales pueden aparecer en el texto del usuario. Antes de marcar se los reemplaza por
// caracteres de uso privado (el orden del original: bow, eow, pad, shift, caps, human, assistant).
const GLYPH_ORDER = [BOW_G, EOW_G, '\ufdd2', SHIFT_G, CAPS_G, HUMAN_G, ASSISTANT_G]
export const LITERAL_MARKER_ESCAPES: ReadonlyMap<string, string> = new Map(
  GLYPH_ORDER.map((glyph, i) => [glyph, String.fromCharCode(0xe000 + i)]),
)
export const ESCAPED_MARKER_LITERALS: ReadonlyMap<string, string> = new Map(
  [...LITERAL_MARKER_ESCAPES].map(([glyph, escape]) => [escape, glyph]),
)

// Clases de carácter.
export const WORDY = 'wordy'
export const HARD = 'hard'
export const DIGIT = 'digit'
export const PUNCT = 'punct'
export const SPACE = 'space'

// Símbolos no ASCII que se tratan como puntuación. Enumerados: ninguna regla de categoría los reproduce.
export const PUNCT_SYMS: ReadonlySet<string> = new Set(
  Array.from('£§«°·»།–—„†•…€№→−√─│└═█（'),
)

// Símbolos (categoría So) de "CJK Symbols and Punctuation" que se miden sin marcadores.
export const IDEOGRAPHIC_SYMBOLS: ReadonlySet<string> = new Set(
  Array.from('〄〒〓〠〶〷〾〿'),
)

// Letras-símbolo que reciben el modelo de palabra completo, igual que las letras latinas.
export const SYMBOL_LETTERS: ReadonlyArray<readonly [number, number]> = [
  [0x16ee, 0x16f0], // números rúnicos
  [0x2160, 0x2188], // números romanos
  [0x24b6, 0x24e9], // letras encerradas
  [0xa6e6, 0xa6ef], // números-letra bamum
]

export const VARIATION_SELECTORS: readonly [number, number] = [0xfe00, 0xfe0f]

// Sufijos que el apóstrofe une a la palabra anterior (minúsculas, palabra completa).
export const CONTRACTION_SUFFIXES: ReadonlySet<string> = new Set(['s', 't', 'd', 'm', 'll', 're', 've'])

// Normalización.
export const STRIP_CONTROL = /[\x01-\x08\x0B-\x1F\x7F\x80-\x9F]/g
export const STRIP_PRIVATE = /[\ue000-\uf8ff]/g
// Solo sustitutos sueltos: un par válido (carácter astral) no se toca.
export const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g
export const FUNNY_SPACE = /[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F]/g
export const QUOTE_FOLD: ReadonlyMap<string, string> = new Map([
  ['\u2018', "'"],
  ['\u2019', "'"],
  ['\u201c', '"'],
  ['\u201d', '"'],
])

// Ley de la costura: ⟨eow⟩ ' ' [marcas de caso] ⟨bow⟩ se escribe sin el espacio.
// Se usa [^\n] y no "." porque "." de JavaScript también excluye \r, \u2028 y \u2029.
export const SEAM_RE = new RegExp(`([^\\n])${EOW_G} ([${SHIFT_G}${CAPS_G}]*)${BOW_G}`, 'g')
