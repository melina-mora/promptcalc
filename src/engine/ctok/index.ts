// Reconstrucción no oficial del conteo de tokens de Claude, sin red y sin API key.
// Port a TypeScript de ctok 1.4.0 (MIT, Sander Land): https://github.com/sanderland/ctok
// Ver THIRD_PARTY_NOTICES.md. El vocabulario se baja solo cuando se pide.

import { MARKER_GLYPHS } from './constants'
import { ByteFloor, buildReverseTrie, countContentTokens } from './tiler'
import type { TilerModel, TrieNode } from './tiler'
import { codepoints } from './unicode'

export type CtokFamily = 'v4.7' | 'v4.8'

interface FamilyScalars {
  messageOverhead: number
  foldQuotes: boolean
  allcapsMin: number | null
  frameBow: boolean
  turnMarkers: boolean
}

interface VocabDoc {
  source: string
  families: Record<CtokFamily, FamilyScalars>
  bytePrefixes: string[]
  pieces: string[]
}

export interface CtokCounter {
  family: CtokFamily
  /** Tokens del contenido, sin el envoltorio fijo del mensaje. */
  countContent: (text: string) => number
  /** Tokens fijos que la API suma por mensaje en esta familia. */
  messageOverhead: number
}

interface Shared {
  doc: VocabDoc
  trie: TrieNode
  unitPieces: Set<string>
  bytes: ByteFloor
}

let sharedPromise: Promise<Shared> | null = null

function loadShared(): Promise<Shared> {
  if (!sharedPromise) {
    sharedPromise = import('./data/claude-vocab-v4_7.json')
      .then((mod) => {
        const doc = (mod.default ?? mod) as unknown as VocabDoc
        const unitPieces = new Set(doc.pieces.filter((p) => codepoints(p).length === 1 && !MARKER_GLYPHS.has(p)))
        return {
          doc,
          trie: buildReverseTrie(doc.pieces),
          unitPieces,
          bytes: new ByteFloor(doc.bytePrefixes, unitPieces),
        }
      })
      .catch((error) => {
        sharedPromise = null // permite reintentar si falló la descarga
        throw error
      })
  }
  return sharedPromise
}

/** Baja el vocabulario (una sola vez) y devuelve un contador para la familia pedida. */
export async function loadCtok(family: CtokFamily = 'v4.8'): Promise<CtokCounter> {
  const shared = await loadShared()
  const scalars = shared.doc.families[family]
  const model: TilerModel = {
    ...scalars,
    unitPieces: shared.unitPieces,
    trie: shared.trie,
    bytes: shared.bytes,
    charCostCache: new Map(),
  }
  return {
    family,
    countContent: (text) => countContentTokens(text, model),
    messageOverhead: scalars.messageOverhead,
  }
}
