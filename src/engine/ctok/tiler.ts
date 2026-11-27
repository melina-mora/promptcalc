// Tiling de costo mínimo sobre el flujo marcado, con el vocabulario indexado en un trie invertido.
// Port a TypeScript de ctok/engine.py (MIT, Sander Land). Ver THIRD_PARTY_NOTICES.md.
//
// Los marcadores estructurales son piezas de costo 1, así que un marcador que ninguna pieza absorbe
// se baldosa a sí mismo. El conteo es la cantidad de baldosas.

import { ESCAPED_MARKER_LITERALS, MARKER_GLYPHS } from './constants'
import { prepare, rawHeadSpace, streamNorm } from './normalize'
import type { StreamModel } from './normalize'
import { codepoints } from './unicode'

export interface TrieNode {
  next: Map<string, TrieNode>
  end: boolean
}

/** Las piezas se guardan al revés: el DP termina una baldosa en cada posición y mira los inicios. */
export function buildReverseTrie(pieces: Iterable<string>): TrieNode {
  const root: TrieNode = { next: new Map(), end: false }
  for (const piece of pieces) {
    let node = root
    const cs = codepoints(piece)
    for (let k = cs.length - 1; k >= 0; k--) {
      let child = node.next.get(cs[k])
      if (!child) {
        child = { next: new Map(), end: false }
        node.next.set(cs[k], child)
      }
      node = child
    }
    node.end = true
  }
  return root
}

const toHex = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const encoder = new TextEncoder()

/** Lo que cuesta un carácter suelto bajo el respaldo de bytes UTF-8. */
export class ByteFloor {
  private readonly tokens: Set<string>

  constructor(prefixes: Iterable<string>, unitChars: Iterable<string>) {
    this.tokens = new Set(prefixes)
    for (const c of unitChars) this.tokens.add(toHex(encoder.encode(c)))
  }

  /** Un token por trozo: el prefijo más largo disponible y luego un byte cada uno. */
  costChar(c: string): number {
    const bs = encoder.encode(c)
    let end = 0
    for (let i = 1; i <= bs.length; i++) if (this.tokens.has(toHex(bs.subarray(0, i)))) end = i
    return (end ? 1 : 0) + (bs.length - end)
  }
}

export interface TilerModel extends StreamModel {
  messageOverhead: number
  unitPieces: ReadonlySet<string>
  trie: TrieNode
  bytes: ByteFloor
  charCostCache: Map<string, number>
}

/**
 * Costo mínimo de baldosar `chars` con piezas de costo 1 más un piso de un carácter.
 * Dentro de una corrida de dígitos ASCII se prefiere la baldosa inicial más corta, para que los
 * grupos de tres queden a la derecha (12345 → 12 | 345). Eso no cambia el mínimo.
 */
export function minVocabTile(chars: string[], root: TrieNode, unitCost: (at: number) => number): number {
  const n = chars.length
  const best = new Array<number>(n + 1).fill(Infinity)
  best[n] = 0
  const following = new Array<number>(n + 1).fill(0)

  const digitTie = (start: number, candidate: number): boolean => {
    if (candidate !== best[start]) return false
    const prev = chars.slice(start, following[start])
    return prev.length > 0 && prev.every((c) => c >= '0' && c <= '9' && c.length === 1)
  }

  for (let end = n; end > 0; end--) {
    // La arista garantizada de un carácter: la pieza del vocabulario si existe, si no el piso de bytes.
    let start = end - 1
    let node = root.next.get(chars[start])
    const candidate = best[end] + (node !== undefined && node.end ? 1 : unitCost(start))
    if (candidate < best[start] || digitTie(start, candidate)) {
      best[start] = candidate
      following[start] = end
    }
    if (node === undefined) continue
    for (start = end - 2; start >= 0; start--) {
      node = node.next.get(chars[start])
      if (node === undefined) break
      if (node.end) {
        const c = best[end] + 1
        if (c < best[start] || digitTie(start, c)) {
          best[start] = c
          following[start] = end
        }
      }
    }
  }
  return best[0]
}

function charCost(model: TilerModel, chIn: string): number {
  const ch = ESCAPED_MARKER_LITERALS.get(chIn) ?? chIn
  let hit = model.charCostCache.get(ch)
  if (hit === undefined) {
    hit = model.unitPieces.has(ch) ? 1 : model.bytes.costChar(ch)
    model.charCostCache.set(ch, hit)
  }
  return hit
}

/**
 * Lo que cuesta una corrida final de `n` saltos de línea además del token propio del marco.
 * El marco agrega dos saltos tras el contenido y un token puede cruzar hacia ellos, así que el costo
 * no es monótono en n.
 */
function frameTail(n: number, model: TilerModel): number {
  if (n === 0) return 0
  const run = new Array<string>(n + 2).fill('\n')
  return minVocabTile(run, model.trie, () => 1) - 1 // el último token es el del marco
}

/** Tokens del contenido (sin el envoltorio fijo del mensaje). */
export function countContentTokens(text: string, model: TilerModel): number {
  const norm = prepare(text, model)
  const nTail = norm.length - norm.replace(/\n+$/, '').length
  const stream = streamNorm(norm, model, rawHeadSpace(text))
  const tail = frameTail(nTail, model)
  if (!stream) return tail
  const chars = codepoints(stream)
  const unitFloor = (j: number): number => (MARKER_GLYPHS.has(chars[j]) ? 1 : charCost(model, chars[j]))
  return minVocabTile(chars, model.trie, unitFloor) + tail
}
