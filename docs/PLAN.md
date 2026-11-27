# Prompt Calculator: plan v0.3 (aprobado 2026-11-27)

Webapp educativa, gratuita y estática, que estima cuántos tokens consumiría un prompt (hasta 10.000 caracteres) en modelos de OpenAI y Claude, según el modelo y el nivel de esfuerzo, y muestra de dónde sale cada dato.

Repo: https://github.com/melina-mora/promptcalc
Sitio: https://melina-mora.github.io/promptcalc/

## Decisiones cerradas

- Audiencia: usuarios individuales, profesionales y estudiantes de IA.
- Costo: $0. Sitio 100% en el cliente, sin backend, en GitHub Pages (repo público).
- Stack: Vite + React + TypeScript. Motor puro en `src/engine`, testeado con Vitest. UI en `src/ui`.
- Modelos del MVP: 3 por proveedor. Claude: Haiku 5.5, Sonnet 5.5, Opus 5.5. OpenAI: niveles Luna, Sol y Astra de la gama GPT-6.x (se resuelve la versión vigente el día de implementar y luego a diario).
- Calidad: indicador cualitativo de "profundidad de razonamiento", sin puntaje de calidad.
- Claude: estimación con rango en el MVP. Conteo exacto con API key propia queda para después.
- Output: presets de longitud (corta 150, media 500, larga 1.500 tokens) más campo manual, y tipos de tarea (clasificar, resumir, redactar, código, analizar). Todos marcados "Supuesto".
- Costo en USD incluido.
- Idioma: español primero; inglés después de completar el MVP.
- Estilo: amigable, con ilustraciones SVG originales, modo claro y oscuro, microtextos explicativos.
- Multiplicadores de razonamiento: se lanza con rangos de fuentes públicas ("Supuesto"). Una medición propia con las APIs reales ("Medido") queda como incremento opcional, con tope de gasto definido por Meli.

## Decisiones posteriores

- 2026-11-27: ctok (reconstrucción no oficial del conteo de Claude, licencia MIT) se usa solo como control cruzado del rango estimado. No calibra ni reemplaza el rango, que sigue siendo el resultado principal. Etiqueta nueva: "De terceros". Detalle y medición en `docs/CTOK.md`.

## Hallazgos que condicionan el diseño

- OpenAI se cuenta exacto en el navegador (o200k_base). Anthropic no publica su tokenizador, solo un endpoint de conteo del lado del servidor.
- Los Claude 4.7 en adelante usan un tokenizador nuevo que produce cerca de un 30% más de tokens para el mismo texto. Los tres modelos del MVP lo comparten, así que alcanza una tabla de calibración.
- El esfuerzo afecta todos los tokens de la respuesta, no solo el razonamiento.
- El catálogo de modelos y los precios cambian cada pocas semanas.
- Los schedules de GitHub Actions se apagan tras 60 días sin actividad en repos públicos. El job diario hace un commit de `status.json` para evitarlo.

## Motor de cálculo

```
T_entrada  OpenAI = conteo exacto o200k_base
T_entrada  Claude = conteo o200k x r(tipo de contenido)      -> rango [min, típico, máx]
T_salida          = base(longitud) x factor(tarea) x verbosidad(esfuerzo)
T_razonamiento    = base(longitud) x factor(tarea) x razonamiento(esfuerzo)
Total = T_entrada + T_razonamiento + T_salida
Costo = T_entrada x p_in + (T_razonamiento + T_salida) x p_out
```

Función pura: misma entrada y misma versión de datos, mismo resultado. La versión de datos se muestra en pantalla.

## Origen de cada dato

| Etiqueta | Significado | Ejemplo |
|---|---|---|
| Oficial | Documentación o herramienta oficial | Precio por millón, conteo exacto de OpenAI |
| Medido | Medido contra una API real | Razón de tokens de Claude por tipo de contenido |
| Supuesto | Criterio propio documentado | Multiplicadores de razonamiento por esfuerzo |
| De terceros | Lo calculó o midió una persona ajena al proyecto y a los proveedores | Control cruzado de Claude con ctok |

## Pipeline de datos diario (incremento 5)

GitHub Actions programado, gratis en repo público.

1. Leer tablas de precios de Anthropic y OpenAI.
2. Calibrar Claude: corpus fijo de unos 20 textos (prosa es, prosa en, código, JSON y markdown) por el endpoint oficial de conteo, razón contra o200k por tipo de contenido. Requiere una API key de Anthropic guardada como secret del repo.
3. Guardar el hash de las páginas de docs de esfuerzo y razonamiento. Si cambian, abrir un Issue para revisión.
4. Validar antes de publicar: esquema JSON, variación de precios bajo un umbral, ningún modelo desaparecido. Si falla, abrir Issue y no publicar.
5. Commit de `catalog.json`, `calibration.json` y `status.json`, y redeploy a Pages.

Publicación automática de precios, lista de modelos y calibración si pasan las validaciones. Los supuestos de esfuerzo y los cambios en docs requieren revisión.

## Pantalla única, mobile first

1. Prompt: textarea con contador (`3.412 / 10.000`) y tokens en vivo.
2. Configuración: hasta 4 modelos, esfuerzo, tipo de tarea y longitud.
3. Resultados: tarjeta por modelo con barra apilada entrada, razonamiento y salida, rango, costo, etiqueta Exacto o Estimado e indicador de profundidad de razonamiento.
4. Cómo se calculó: acordeón con fórmula y etiquetas de origen.
5. Datos y fuentes: fecha de última actualización y links.
6. Visor de tokens: el prompt pintado en bloques por token. Exacto en OpenAI, no disponible en Claude.

## Estructura del repo

```
promptcalc/
  src/engine/        tokenizadores, estimación, lector del catálogo
  src/ui/            interfaz
  data/              catalog.json, calibration.json, status.json
  scripts/           job de actualización diaria
  .github/workflows/ deploy.yml, update-data.yml
  docs/              plan y decisiones de arquitectura
```

## Incrementos

Cada uno se publica en Pages y se revisa antes de seguir.

1. Esqueleto desplegado: Vite, React, TS, CI a Pages, textarea de 10k, conteo exacto de OpenAI, tests.
2. Claude estimado: corpus de referencia, detección de tipo de contenido, rango. Incluye el control cruzado con ctok (2b), ver `docs/CTOK.md`.
3. Esfuerzo y output: selectores, tabla de supuestos, 3 escenarios, barras apiladas, visor de tokens.
4. Costo y catálogo JSON con fuentes y etiquetas.
5. Pipeline diario, validaciones, `status.json` y panel de fuentes.
6. Comparador y capa educativa: explicaciones, tooltips, casos de ejemplo.
7. Pulido: accesibilidad, mobile, rendimiento.

Después del MVP: inglés, medición propia de razonamiento, conteo exacto de Claude con API key del usuario, más proveedores.

## Pasos manuales de Meli

- Repo, Settings, Pages, Source: GitHub Actions (necesario para el primer despliegue).
- Incremento 5: crear una API key de Anthropic y cargarla en Settings, Secrets and variables, Actions. Nunca pegarla en el chat.

## Incremento 3: esfuerzo y salida (decisiones)

- Total = entrada + razonamiento + respuesta. Razonamiento y respuesta facturan como tokens de salida.
- Razonamiento = base de la tarea en esfuerzo medio × multiplicador del esfuerzo. Ningún proveedor publica cifras por nivel: todo es **Supuesto** con fuentes de terceros (tabla en `src/engine/effort.ts`). Los niveles muy alto y máximo son los menos confiables.
- Simplificación frente a la fórmula original: la tarea ya no multiplica la longitud de la respuesta. La tarea fija el razonamiento base y sugiere una longitud (corta 150, media 500, larga 1.500); la persona puede cambiarla o escribir un valor a mano.
- Cada modelo declara sus niveles y su nivel por defecto (`effort` en el catálogo). Si el nivel elegido no existe en el modelo, se usa el más cercano y se avisa. Confirmado en documentación: Claude 5.5 acepta bajo a máximo (por defecto: Haiku y Opus medio, Sonnet alto); Luna acepta además "sin razonamiento"; Astra acepta bajo a máximo; Sol no acepta "sin razonamiento". Sin confirmar: niveles muy alto y máximo de Sol, y el nivel por defecto de Astra.
- Mínimo y máximo juntan los extremos de cada pieza: son los bordes de lo plausible, no un intervalo de confianza.
- Visor de tokens solo para OpenAI (exacto). Claude no tiene visor porque Anthropic no publica su tokenizador.
- Pendiente para el incremento 4: confirmar los identificadores GPT-6 (Luna, Sol, Astra) y sus versiones.
