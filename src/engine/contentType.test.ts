import { describe, expect, it } from 'vitest'
import { detectContentType } from './contentType'

describe('detectContentType', () => {
  it('reconoce prosa en español', () => {
    expect(detectContentType('Resume el siguiente artículo en tres puntos clave y explica cada uno con un ejemplo.')).toBe('prosa-es')
  })

  it('reconoce prosa en inglés', () => {
    expect(detectContentType('Summarize the following article in three key points and explain each with an example.')).toBe('prosa-en')
  })

  it('reconoce código por sus líneas', () => {
    expect(detectContentType('function add(a, b) {\n  return a + b;\n}')).toBe('codigo')
    expect(detectContentType('def suma(a, b):\n    return a + b')).toBe('codigo')
  })

  it('reconoce un bloque de código dentro de markdown', () => {
    const md = 'Revisa esto:\n```ts\nconst x = 1\nconst y = 2\nconsole.log(x + y)\n```'
    expect(detectContentType(md)).toBe('codigo')
  })

  it('reconoce JSON y HTML como datos estructurados', () => {
    expect(detectContentType('{"nombre": "Ana", "edad": 30, "activa": true}')).toBe('datos')
    expect(detectContentType('<div class="a"><p>Hola</p><span>mundo</span></div>')).toBe('datos')
  })

  it('reconoce chino, japonés y coreano', () => {
    expect(detectContentType('请总结这篇文章的三个要点')).toBe('cjk')
  })

  it('no confunde una frase con una coma o llave suelta con código', () => {
    expect(detectContentType('Hola, ¿cómo estás? Necesito ayuda con mi tarea de historia.')).toBe('prosa-es')
  })

  it('usa español por defecto con texto vacío o ambiguo', () => {
    expect(detectContentType('')).toBe('prosa-es')
    expect(detectContentType('OK')).toBe('prosa-es')
  })

  it('es determinístico', () => {
    const text = 'Explain how a hash table works.'
    expect(detectContentType(text)).toBe(detectContentType(text))
  })
})
