# Avisos de terceros

## ctok

El control cruzado de Claude (`src/engine/ctok/`) es una adaptación a TypeScript de **ctok** 1.4.0, de Sander Land, distribuida bajo licencia MIT.

- Repositorio: https://github.com/sanderland/ctok
- Qué se adaptó: la normalización del texto, el tiling de costo mínimo y las tablas medidas. El vocabulario reducido (`src/engine/ctok/data/claude-vocab-v4_7.json`) sale de `pieces_v4_7.json` de ctok. Las tablas de Unicode de `src/engine/ctok/data/` se generan con Python 15.1 y el módulo `regex`, que es lo que usa ctok.
- Cómo se regenera: `scripts/build-claude-vocab.py`. Cómo se verifica contra el original: `scripts/ctok-oracle.py`.
- ctok no es oficial ni está afiliado a Anthropic.

```
MIT License

Copyright (c) 2026 Sander Land

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
