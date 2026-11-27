import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadCtok } from './index'
import type { CtokCounter } from './index'
import fixture from './oracle.fixture.json'

type Row = [text: string, v47: number, v48: number]

const show = (text: string): string => JSON.stringify(text.length > 60 ? `${text.slice(0, 60)}…` : text)

function compare(rows: Row[], v47: CtokCounter, v48: CtokCounter) {
  const wrong: string[] = []
  for (const [text, e47, e48] of rows) {
    const g47 = v47.countContent(text) + v47.messageOverhead
    const g48 = v48.countContent(text) + v48.messageOverhead
    if (g47 !== e47 || g48 !== e48) wrong.push(`${show(text)} v4.7 ${g47}/${e47} v4.8 ${g48}/${e48}`)
  }
  return wrong
}

describe('ctok: coincidencia con la librería original', () => {
  let v47: CtokCounter
  let v48: CtokCounter

  beforeAll(async () => {
    v47 = await loadCtok('v4.7')
    v48 = await loadCtok('v4.8')
  })

  it('reproduce los conteos de ctok 1.4.0 en el corpus versionado', () => {
    const wrong = compare(fixture as Row[], v47, v48)
    expect(wrong.slice(0, 15)).toEqual([])
  })

  // Barrido completo (cientos de miles de casos). Se activa con: CTOK_SWEEP=/tmp/sweep.json npm test
  const sweep = process.env.CTOK_SWEEP
  it.skipIf(!sweep)('reproduce los conteos en el barrido completo', () => {
    const rows = JSON.parse(readFileSync(sweep as string, 'utf8')) as Row[]
    const wrong = compare(rows, v47, v48)
    console.log(`barrido: ${rows.length} casos, ${wrong.length} diferencias`)
    expect(wrong.slice(0, 40)).toEqual([])
  }, 600_000)
})
