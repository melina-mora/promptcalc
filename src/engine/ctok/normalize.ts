// Texto → flujo marcado: todo lo que ocurre antes del tiling.
//
//   NFC + comillas → clases → marcas de caso → marcadores de límite de palabra
//
// Port a TypeScript de ctok/normalize.py (MIT, Sander Land). Ver THIRD_PARTY_NOTICES.md.
// Cada regla es una reescritura de diseño o un hecho medido contra count_tokens; aquí no hay costos.

import {
  ASSISTANT_G, BOW_G, CAPS_G, CONTRACTION_SUFFIXES, DIGIT, EOW_G, ESCAPED_MARKER_LITERALS, FUNNY_SPACE, HARD,
  HUMAN_G, IDEOGRAPHIC_SYMBOLS, LITERAL_MARKER_ESCAPES, LONE_SURROGATE, PUNCT, PUNCT_SYMS, QUOTE_FOLD, SEAM_RE,
  SHIFT_G, SPACE, STRIP_CONTROL, STRIP_PRIVATE, SYMBOL_LETTERS, TURN_GLYPHS, VARIATION_SELECTORS, WORDY,
} from './constants'
import { category, codepoints, firstChar, hasCombiningClass, hasLowercaseProp, hasUppercaseProp, isAlphabetic, isMark, lastChar } from './unicode'

/** Lo que el normalizador necesita saber de la familia de tokenizador. */
export interface StreamModel {
  foldQuotes: boolean
  allcapsMin: number | null
  frameBow: boolean
  turnMarkers: boolean
}

const STRAY_MARK = 'stray_mark'
const TURN_RUN = 'turn'
const TURN_ATOMS: Record<string, string> = { human: HUMAN_G, assistant: ASSISTANT_G }

// Python usaba ASCII|IGNORECASE. La bandera i de JavaScript sin "u" tampoco pliega ſ ni K a ASCII.
const NAMESPACE = /(?<=<)(\/?)\/?antml:(?:\/?antml:)*(?=[^<>])/gi
const TURN = /(?<=\n\n)(human|assistant):/gi

// Python 3.13 trae Unicode 15.1. Los modelos conocen estos pares de Unicode 16.
const NEW_CASE_PAIRS: ReadonlyMap<string, string> = new Map([
  ['\u1c89', '\u1c8a'],
  ['\ua7cb', '\u0264'],
  ['\ua7cc', '\ua7cd'],
  ['\ua7da', '\ua7db'],
  ['\ua7dc', '\u019b'],
])
const NEW_CASE_VALUES: ReadonlySet<string> = new Set(NEW_CASE_PAIRS.values())
const NEW_CASED: ReadonlySet<string> = new Set([...NEW_CASE_PAIRS.keys(), ...NEW_CASE_VALUES])

// Para los modelos no tiene mayúscula, aunque Unicode llame capital a "\u03f4".
const UNCASED: ReadonlySet<string> = new Set(['\u03f4'])

function lower(text: string): string {
  let out = ''
  for (const c of text) out += UNCASED.has(c) ? c : (NEW_CASE_PAIRS.get(c) ?? c.toLowerCase())
  return out
}

/** Una mayúscula es la que baja a otra cosa: "ϓ", "ℂ" o "ℳ" son Lu sin minúscula y miden sin caso. */
function isUpper(c: string): boolean {
  if (UNCASED.has(c)) return false
  return NEW_CASE_PAIRS.has(c) || (hasUppercaseProp(c) && lower(c) !== c)
}

function isLower(c: string): boolean {
  return NEW_CASE_VALUES.has(c) || hasLowercaseProp(c)
}

function spanIsUpper(chars: string[]): boolean {
  const cased = chars.filter((c) => isUpper(c) || isLower(c))
  return cased.length > 0 && cased.every(isUpper)
}

/** Aplica la normalización medida. Las comillas curvas solo se pliegan en la familia v3. */
export function nfc(text: string, foldQuotes: boolean): string {
  let t = text.replace(LONE_SURROGATE, '\ufffd')
  t = t.normalize('NFC').replace(STRIP_CONTROL, '').replace(/\x00/g, ' ')
  // Claude compone SARA AM tailandés descompuesto; NFC no lo hace.
  t = t.replace(/\u0e4d\u0e32/g, '\u0e33')
  t = t.replace(STRIP_PRIVATE, '')
  if (foldQuotes) t = t.replace(/[\u2018\u2019\u201c\u201d]/g, (c) => QUOTE_FOLD.get(c) ?? c)
  return t.replace(FUNNY_SPACE, ' ')
}

function isHardCp(o: number): boolean {
  return (
    o >= 0x10000 || // todo lo astral
    (o >= 0x4e00 && o <= 0x9fff) || // CJK unificado
    (o >= 0x3400 && o <= 0x4dbf) || // CJK extensión A
    (o >= 0xf900 && o <= 0xfaff) || // CJK compatibilidad
    (o >= 0xac00 && o <= 0xd7a3) || // sílabas hangul
    // Marcas de iteración y cierre ideográficas: son letras por categoría pero siguen la corrida Han.
    o === 0x3005 || o === 0x3006 || (o >= 0x3031 && o <= 0x3035) || o === 0x303b || o === 0x303c
  )
}

const classCache = new Map<string, string>()

/** Clase de flujo de un punto de código, derivada de datos Unicode y tablas medidas. */
export function classify(c: string): string {
  let hit = classCache.get(c)
  if (hit === undefined) {
    hit = classifyUncached(c)
    classCache.set(c, hit)
  }
  return hit
}

function classifyUncached(c: string): string {
  if (TURN_GLYPHS.has(c)) return TURN_RUN
  if (NEW_CASED.has(c)) return WORDY
  const o = c.codePointAt(0) ?? 0
  const cat = category(c)
  if (cat[0] === 'Z' || '\t\n\r\f\v'.includes(c)) return SPACE
  if (SYMBOL_LETTERS.some(([lo, hi]) => lo <= o && o <= hi)) return WORDY
  if (cat === 'Nd' && (o < 0x80 || (o >= 0x0660 && o <= 0x0669) || (o >= 0x06f0 && o <= 0x06f9))) return DIGIT
  // La puntuación y los símbolos ASCII forman una sola corrida PUNCT (==, =>, });).
  if (o < 0x80 && (cat[0] === 'P' || cat[0] === 'S')) return PUNCT
  if (PUNCT_SYMS.has(c)) return PUNCT
  if (o >= VARIATION_SELECTORS[0] && o <= VARIATION_SELECTORS[1]) return HARD
  if (isMark(c)) return o < 0x10000 && isAlphabetic(c) ? WORDY : HARD
  if (cat[0] === 'L' && !isHardCp(o)) return WORDY
  return HARD
}

/**
 * Cuando el span es una palabra entera con capital inicial pasa a ⟨shift⟩ + minúsculas; todo en
 * mayúsculas pasa a ⟨caps⟩ solo si la familia lo habilita (allcapsMin). Cualquier otro caso queda literal.
 */
export function markCase(span: string, allcapsMin: number | null, headMark = false): string {
  if (headMark) return span
  const chars = codepoints(span)
  if (span.includes('İ') || span.includes('ẞ')) {
    const tail = chars.slice(1)
    if (
      isUpper(chars[0]) &&
      !'İẞ'.includes(chars[0]) &&
      !tail.some((c) => !'İẞ'.includes(c) && isUpper(c))
    ) {
      return SHIFT_G + lower(chars[0]) + tail.map((c) => ('İẞ'.includes(c) ? c : lower(c))).join('')
    }
    return span
  }
  const unlowerable = chars.some(
    (c) =>
      (NEW_CASED.has(c) || 'LM'.includes(category(c)[0])) && !isLower(c) && (!isUpper(c) || lower(c) === c),
  )
  if (allcapsMin !== null && spanIsUpper(chars) && chars.length >= allcapsMin && !unlowerable) {
    // El cuerpo de ⟨caps⟩ baja Σ a σ en todas partes, sin regla de sigma final.
    return CAPS_G + lower(span).replace(/ς/g, 'σ')
  }
  if (lower(chars[0]) === chars[0]) return span
  if (isUpper(chars[0]) && !chars.slice(1).some(isUpper)) return SHIFT_G + lower(span)
  return span
}

// ---- el flujo marcado ---------------------------------------------------------------------------

type Run = [cls: string, body: string]

const isSelector = (ch: string): boolean => {
  const o = ch.codePointAt(0) ?? 0
  return o >= VARIATION_SELECTORS[0] && o <= VARIATION_SELECTORS[1]
}

/** Marca no alfabética del BMP: cierra la palabra. Los selectores de variación son la excepción. */
function isSeparator(c: string): boolean {
  return (c.codePointAt(0) ?? 0) < 0x10000 && isMark(c) && !isSelector(c) && !isAlphabetic(c)
}

function isSyriacVowel(c: string): boolean {
  const o = c.codePointAt(0) ?? 0
  return o === 0x0711 || (o >= 0x0730 && o <= 0x073f)
}

/** Marca combinante en un lugar donde nada antes puede ser su base. */
function isStrayMark(c: string): boolean {
  if (isSyriacVowel(c)) return false
  return hasCombiningClass(c) && !isSeparator(c)
}

/** Los dígitos ASCII no llevan borde propio; el resto del BMP sí. */
function digitBorder(ch: string): boolean {
  const cat = category(ch)
  const o = ch.codePointAt(0) ?? 0
  return (cat === 'No' || (cat === 'Nd' && o >= 0x80)) && o < 0x10000
}

/** Si el escritor de marcadores de borde puede reclamar este carácter. */
function marksLikePunct(chIn: string): boolean {
  const ch = ESCAPED_MARKER_LITERALS.get(chIn) ?? chIn
  const o = ch.codePointAt(0) ?? 0
  if (o >= 0x10000 || NEW_CASED.has(ch)) return false
  if (o >= 0xd7a4 && o <= 0xd7af) return false // cola sin asignar del bloque hangul
  const cat = category(ch)
  const ideographicPunct =
    o >= 0x3001 && o <= 0x303f && (cat[0] === 'P' || cat[0] === 'M' || IDEOGRAPHIC_SYMBOLS.has(ch))
  return !ideographicPunct && (isSeparator(ch) || cat[0] === 'P' || cat[0] === 'S' || cat === 'Cf' || cat === 'Cn')
}

const hardBow = (body: string): boolean =>
  body.length > 0 && (isSelector(firstChar(body)) || marksLikePunct(firstChar(body)) || digitBorder(firstChar(body)))

const hardEow = (body: string): boolean =>
  body.length > 0 && (isSelector(lastChar(body)) || marksLikePunct(lastChar(body)) || digitBorder(lastChar(body)))

/** Qué alternativa del pretokenizador reclama un carácter de una corrida HARD. */
function hardKind(ch: string): string {
  if (marksLikePunct(ch)) return 'punct'
  if (digitBorder(ch)) return 'number'
  return 'letter'
}

/** Corridas maximales de una misma clase. */
function splitRuns(norm: string): Run[] {
  if (!norm) return []
  const chars = codepoints(norm)
  const out: Run[] = []
  let cur = chars[0]
  let curCls = classify(chars[0])
  if (curCls === WORDY && isStrayMark(chars[0])) curCls = STRAY_MARK
  for (let k = 1; k < chars.length; k++) {
    const ch = chars[k]
    const c = classify(ch)
    if (curCls === STRAY_MARK && c === WORDY && isStrayMark(ch)) {
      cur += ch
    } else if (c === curCls) {
      cur += ch
    } else if (c === WORDY && isStrayMark(ch) && curCls !== WORDY) {
      out.push([curCls, cur])
      cur = ch
      curCls = STRAY_MARK
    } else {
      out.push([curCls, cur])
      cur = ch
      curCls = c
    }
  }
  out.push([curCls, cur])

  // Una corrida HARD no es homogénea: se parte donde cambia el tipo de carácter.
  const split: Run[] = []
  for (const [cls0, body0] of out) {
    let cls = cls0
    let body = body0
    if (cls === TURN_RUN) {
      cls = PUNCT
      body = body + ':' // el marcador de turno es dueño de exactamente un dos puntos
    }
    const cs = codepoints(body)
    if (cls !== HARD || cs.length === 1) {
      split.push([cls, body])
      continue
    }
    let piece = cs[0]
    let kind = hardKind(piece)
    for (let k = 1; k < cs.length; k++) {
      const ch = cs[k]
      if (isSelector(ch) || hardKind(ch) === kind) {
        piece += ch
      } else {
        split.push([cls, piece])
        piece = ch
        kind = hardKind(ch)
      }
    }
    split.push([cls, piece])
  }
  return split
}

/** Un apóstrofe solo que abre la palabra siguiente (a 'b, 'First). */
function opensWord(runs: Run[], i: number): boolean {
  return runs[i][1] === "'" && i + 1 < runs.length && (runs[i + 1][0] === WORDY || runs[i + 1][0] === STRAY_MARK)
}

function takesRightBorder(cls: string, body: string): boolean {
  return cls === PUNCT || hardEow(body)
}

/** `it's` es un solo límite de palabra: el apóstrofe hace de ⟨bow⟩ para el sufijo. */
function contractionSeam(runs: Run[], i: number): boolean {
  if (!CONTRACTION_SUFFIXES.has(runs[i][1]) || i === 0) return false
  const [prevCls, prevBody] = runs[i - 1]
  if (prevCls !== PUNCT || prevBody !== "'") return false
  return i < 2 || !takesRightBorder(runs[i - 2][0], runs[i - 2][1])
}

/** Reconoce cadenas reservadas en el texto crudo y luego normaliza y protege el resto. */
export function prepare(text: string, model: StreamModel): string {
  const t = text.replace(NAMESPACE, '$1')
  const parts = model.turnMarkers ? t.split(TURN) : [t]
  return parts
    .map((part, i) => {
      if (i % 2) return TURN_ATOMS[part.toLowerCase()]
      return nfc(part, model.foldQuotes).replace(/[\ufdd0-\ufdd6]/g, (c) => LITERAL_MARKER_ESCAPES.get(c) ?? c)
    })
    .join('')
}

/** Si el texto crudo trae el espacio inicial que el marco absorbe. */
export const rawHeadSpace = (text: string): boolean => text.startsWith(' ')

/** El flujo marcado sobre texto ya normalizado (con los literales protegidos por `prepare`). */
export function streamNorm(normIn: string, model: StreamModel, rawHead: boolean): string {
  let norm = normIn.replace(/\n+$/, '')
  // Un solo espacio inicial lo absorbe el ⟨bow⟩ del marco; dos o más son un token de espacios.
  if (model.frameBow && rawHead && norm.startsWith(' ') && !norm.startsWith('  ')) norm = norm.slice(1)

  const runs = splitRuns(norm)
  if (runs.length === 0) return model.frameBow ? BOW_G : ''
  const nRuns = runs.length

  /** ¿Este lado de la corrida i toca un espacio? Solo un espacio cuenta. */
  const bordersSpace = (i: number, side: -1 | 1): boolean => {
    const j = i + side
    if (j < 0) return model.frameBow
    if (j >= nRuns) return false
    if (runs[j][0] !== SPACE) return false
    if (side < 0) return runs[j][1].endsWith(' ')
    return runs[j][1].startsWith(' ') && !runs[j][1].startsWith('  ')
  }

  const first = runs[0]
  const headQuote = opensWord(runs, 0)
  const hasOwnBow =
    !headQuote &&
    (first[0] === WORDY ||
      first[0] === PUNCT ||
      first[0] === STRAY_MARK ||
      hardBow(first[1]) ||
      (first[0] === SPACE && first[1].startsWith(' ')))
  const out: string[] = hasOwnBow || !model.frameBow ? [] : [headQuote ? ' ' : BOW_G]

  for (let i = 0; i < nRuns; i++) {
    const [cls, body] = runs[i]
    if (cls === WORDY) {
      const fused = i > 0 && runs[i - 1][0] === STRAY_MARK
      let n = markCase(body, model.allcapsMin, fused)
      let pre = ''
      while (n[0] === SHIFT_G || n[0] === CAPS_G) {
        pre += n[0]
        n = n.slice(1)
      }
      const bow = fused || contractionSeam(runs, i) ? '' : BOW_G
      out.push(pre + bow + n + EOW_G)
    } else if (cls === STRAY_MARK) {
      const letterFollows = i + 1 < nRuns && runs[i + 1][0] === WORDY
      out.push(BOW_G + body + (letterFollows ? '' : EOW_G))
    } else if (cls === PUNCT || hardBow(body) || hardEow(body)) {
      const takesBow = bordersSpace(i, -1) && !opensWord(runs, i) && (cls === PUNCT || hardBow(body))
      out.push(
        (takesBow ? BOW_G : '') + body + (bordersSpace(i, 1) && (cls === PUNCT || hardEow(body)) ? EOW_G : ''),
      )
    } else {
      out.push(body) // escrituras HARD y espacios: sin marcadores
    }
  }
  return out.join('').replace(SEAM_RE, `$1${EOW_G}$2${BOW_G}`)
}
