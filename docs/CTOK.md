# Control cruzado con ctok

Decisión (2026-11-27): ctok se usa **solo como control cruzado** del rango estimado de Claude. No calibra ni reemplaza el rango.

## Qué es

ctok reconstruye sin red el conteo de tokens de Claude. Su autor lo contrastó con respuestas reales de `count_tokens`. En Claude 4.7 reproduce el conteo exacto en 962.054 de 962.054 textos de prueba. Para Sonnet 5 y posteriores usa la familia v4.8: mismo vocabulario con un envoltorio de 6 tokens y sin marcadores de turno.

## Cómo se usa en la app

- `src/engine/ctok/` es el port a TypeScript. Se carga bajo demanda: unos 7 KB de código y 48 KB de vocabulario, comprimidos. No entra en el paquete inicial.
- El control cuenta solo el contenido, sin el envoltorio fijo del mensaje, igual que la estimación.
- `compareWithEstimate` dice si el conteo de ctok cae dentro del rango, por debajo (la estimación se pasa) o por encima (se queda corta).
- Etiquetas: **De terceros** y **No oficial**. El origen del rango sigue siendo **Supuesto**.

## Límites conocidos

- Haiku 5.5 y Opus 5.5 no están documentados por ctok. Se asume la familia v4.8.
- Opus 5.5 cuenta 2 tokens más que Opus 5 y Opus 5 no cuenta los espacios finales. Ninguna de las dos diferencias se corrige aquí.
- No hay forma de confirmarlo sin la API de Anthropic. Con la API key del repo (incremento 5) se puede medir cuánto se aparta.

## Fidelidad del port

`scripts/ctok-oracle.py` corre ctok original (Python) y genera casos con el conteo esperado. `src/engine/ctok/oracle.test.ts` exige que el port dé el mismo número en las familias v4.7 y v4.8.

- Corpus versionado: 5.470 casos (texto a mano, fuzz y muestra de todo el BMP y de los planos astrales).
- Barrido completo (no versionado): 585.624 casos, con todos los caracteres del BMP en 8 contextos. Cero diferencias.
- Fuzz adicional con otra semilla: 105.264 casos, con textos de hasta 300 elementos. Cero diferencias.
- Para correr el barrido: `python3 scripts/ctok-oracle.py sweep /tmp/sweep.json` y luego `CTOK_SWEEP=/tmp/sweep.json npm test`.

Unicode: ctok toma categorías de Python (Unicode 15.1) y las propiedades Alphabetic y Marca del módulo `regex`. Para que el resultado no dependa del navegador, las tablas se fijan en `src/engine/ctok/data/` con `scripts/build-claude-vocab.py`.

## Medición contra la tabla de razones (2026-11-27)

Se compararon las razones de la tabla (`src/engine/claude.ts`) con ctok sobre 545 fragmentos de texto real: documentos del repo en español, READMEs de dependencias en inglés, código TypeScript y JSON. Razón = tokens de contenido de ctok sobre tokens o200k.

| Tipo | Mediana de ctok | Típico de la tabla | Fragmentos dentro del rango |
|---|---|---|---|
| Código | 1,59 a 1,63 | 1,58 | 62% a 82% |
| Datos (JSON) | 1,42 a 1,43 | 1,40 | 88% a 100% |
| Prosa en español | 1,67 a 1,70 | 1,60 | 80% a 100% |
| Prosa en inglés | 1,50 a 1,52 | 1,40 | 54% a 74% |

Lectura: la tabla acierta el centro en código y datos, y se queda baja en un 5% a 7% en español e inglés. Una frase corta y simple puede caer fuera del rango (por ejemplo, 19 tokens en ctok contra un rango de 23 a 27 para una instrucción en inglés de 17 tokens en o200k). Es la razón de tener el control cruzado a la vista.

Sesgo de la muestra: son textos técnicos del propio proyecto, no prompts de usuarios. No es una medición contra la API real.
