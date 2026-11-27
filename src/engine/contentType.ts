import type { ContentType } from './types'

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  'prosa-es': 'Prosa en español',
  'prosa-en': 'Prosa en inglés',
  codigo: 'Código',
  datos: 'Datos estructurados (JSON, HTML)',
  cjk: 'Chino, japonés o coreano',
}

export const CONTENT_TYPES = Object.keys(CONTENT_TYPE_LABELS) as ContentType[]

const ES_WORDS = new Set(
  ('el la los las de que y en un una es por con para se del al lo como más pero sus le ya este esta también muy sin sobre entre cuando ' +
    'todo hay son está fue ser tiene tu mi nos si no qué cómo cuál explica resume escribe dame necesito quiero puedes debe').split(' '),
)
const EN_WORDS = new Set(
  ('the and of to in is that it for with as was on are be this by at or from an have not but you your what which will can all they ' +
    'their has one would about into write explain summarize please make give need want should must').split(' '),
)

const CJK_CHAR = /[぀-ヿ㐀-䶿一-鿿가-힯]/gu
const TAG = /<\/?[a-zA-Z][\w-]*(?:\s[^<>]*)?>/g
const FENCE = /```[\s\S]*?(?:```|$)/g
const CODE_LINE =
  /^\s*(?:import |from \S+ import |export |const |let |var |function |def |class |public |private |return\b|if\s*\(|for\s*\(|while\s*\(|#include|using |package |fn |func |async |await )|[;{}]\s*$|=>/

function looksLikeJson(text: string): boolean {
  const first = text[0]
  const last = text[text.length - 1]
  const wrapped = (first === '{' && last === '}') || (first === '[' && last === ']')
  if (!wrapped) return false
  try {
    JSON.parse(text)
    return true
  } catch {
    // JSON con errores o con comentarios: se decide por la densidad de símbolos.
    const structural = (text.match(/[{}[\]":,]/g) ?? []).length
    return structural / text.length > 0.2
  }
}

/**
 * Detecta el tipo de contenido dominante con reglas simples y determinísticas.
 * Es una heurística: la interfaz deja corregir el resultado a mano.
 */
export function detectContentType(text: string): ContentType {
  const trimmed = text.trim()
  if (trimmed === '') return 'prosa-es'

  const letters = (trimmed.match(/\p{L}/gu) ?? []).length
  const cjk = (trimmed.match(CJK_CHAR) ?? []).length
  if (letters > 0 && cjk / letters > 0.3) return 'cjk'

  if (looksLikeJson(trimmed)) return 'datos'
  const tagChars = (trimmed.match(TAG) ?? []).reduce((sum, tag) => sum + tag.length, 0)
  if (tagChars / trimmed.length > 0.25) return 'datos'

  const fencedChars = (trimmed.match(FENCE) ?? []).reduce((sum, block) => sum + block.length, 0)
  if (fencedChars / trimmed.length > 0.4) return 'codigo'
  const lines = trimmed.split('\n').filter((line) => line.trim() !== '')
  const codeLines = lines.filter((line) => CODE_LINE.test(line)).length
  if (lines.length > 0 && codeLines / lines.length >= 0.5) return 'codigo'

  const words = trimmed.toLowerCase().match(/\p{L}+/gu) ?? []
  let es = 0
  let en = 0
  for (const word of words) {
    if (ES_WORDS.has(word)) es += 1
    if (EN_WORDS.has(word)) en += 1
  }
  es += (trimmed.match(/[¿¡ñáéíóúü]/gi) ?? []).length * 0.5
  return en > es ? 'prosa-en' : 'prosa-es'
}
