// Equivalentes de las funciones de unicodedata de Python que usa ctok.
// Port a TypeScript de ctok (MIT, Sander Land). Ver THIRD_PARTY_NOTICES.md.

import { COMBINING_RANGES } from './data/combining'
import { NEWER_ALPHABETIC, NEWER_MARK, UNASSIGNED_RANGES } from './data/unassigned'

const CATEGORIES = [
  'Lu', 'Ll', 'Lt', 'Lm', 'Lo', 'Mn', 'Mc', 'Me', 'Nd', 'Nl', 'No', 'Pc', 'Pd', 'Ps', 'Pe', 'Pi', 'Pf', 'Po',
  'Sm', 'Sc', 'Sk', 'So', 'Zs', 'Zl', 'Zp', 'Cc', 'Cf', 'Cs', 'Co', 'Cn',
] as const

/**
 * ctok usa Unicode 15.1. Un carácter del BMP que esa versión deja sin asignar se trata como sin
 * asignar aunque el navegador (con Unicode más nuevo) ya lo conozca.
 */
function isUnassigned151(ch: string): boolean {
  const o = ch.codePointAt(0) ?? 0
  if (o >= 0x10000) return false
  let lo = 0
  let hi = UNASSIGNED_RANGES.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const [a, b] = UNASSIGNED_RANGES[mid]
    if (o < a) hi = mid - 1
    else if (o > b) lo = mid + 1
    else return true
  }
  return false
}

const categoryTests = CATEGORIES.map((name) => [name, new RegExp(`^\\p{${name}}$`, 'u')] as const)
const categoryCache = new Map<string, string>()

/** Categoría general de un carácter (un punto de código), como unicodedata.category. */
export function category(ch: string): string {
  let hit = categoryCache.get(ch)
  if (hit === undefined) {
    if (isUnassigned151(ch)) {
      categoryCache.set(ch, 'Cn')
      return 'Cn'
    }
    hit = categoryTests.find(([, re]) => re.test(ch))?.[0] ?? 'Cn'
    categoryCache.set(ch, hit)
  }
  return hit
}

const ALPHABETIC = /^\p{Alphabetic}$/u
const MARK = /^\p{M}$/u
const UPPERCASE = /^\p{Uppercase}$/u
const LOWERCASE = /^\p{Lowercase}$/u

export const isAlphabetic = (ch: string): boolean =>
  isUnassigned151(ch) ? NEWER_ALPHABETIC.has(ch.codePointAt(0) ?? 0) : ALPHABETIC.test(ch)
export const isMark = (ch: string): boolean =>
  isUnassigned151(ch) ? NEWER_MARK.has(ch.codePointAt(0) ?? 0) : MARK.test(ch)
// str.isupper() / str.islower() sobre un solo carácter equivalen a estas propiedades.
export const hasUppercaseProp = (ch: string): boolean => !isUnassigned151(ch) && UPPERCASE.test(ch)
export const hasLowercaseProp = (ch: string): boolean => !isUnassigned151(ch) && LOWERCASE.test(ch)

/** Clase de combinación canónica distinta de cero (solo BMP, que es donde ctok la consulta). */
export function hasCombiningClass(ch: string): boolean {
  const o = ch.codePointAt(0) ?? 0
  if (o >= 0x10000) return false
  return COMBINING_RANGES.some(([lo, hi]) => lo <= o && o <= hi)
}

/** Primer y último punto de código de una cadena no vacía. */
export function firstChar(s: string): string {
  return String.fromCodePoint(s.codePointAt(0) ?? 0)
}

export function lastChar(s: string): string {
  const n = s.length
  if (n >= 2) {
    const low = s.charCodeAt(n - 1)
    const high = s.charCodeAt(n - 2)
    if (low >= 0xdc00 && low <= 0xdfff && high >= 0xd800 && high <= 0xdbff) return s.slice(n - 2)
  }
  return s.slice(n - 1)
}

export const codepoints = (s: string): string[] => Array.from(s)
