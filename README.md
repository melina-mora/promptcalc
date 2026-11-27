# Prompt Calculator

Herramienta educativa y gratuita para entender cuántos tokens gasta un prompt en modelos de OpenAI y Claude.

**Sitio:** https://melina-mora.github.io/promptcalc/

## Estado

Incremento 2 de 7: conteo **exacto** de tokens de entrada para OpenAI (tokenizador `o200k_base`) y **estimación con rango** para Claude, marcada como "Supuesto" porque sale de mediciones públicas de terceros. Un **control cruzado** con ctok (reconstrucción no oficial, "De terceros") contrasta ese rango. Esfuerzo, costos y actualización diaria de datos llegan en los próximos incrementos. El plan completo está en [`docs/PLAN.md`](docs/PLAN.md).

## Cómo se calcula

- El texto se procesa en tu navegador. No se envía a ningún servidor.
- Cada dato lleva una etiqueta de origen: **Oficial** (documentación o herramienta oficial), **Medido** (medido contra una API real), **Supuesto** (criterio propio documentado) o **De terceros** (lo calculó alguien ajeno al proyecto y a los proveedores).
- Con OpenAI el conteo es exacto. Anthropic no publica su tokenizador, así que para Claude se muestra un rango estimado a partir del conteo de OpenAI y una razón por tipo de contenido (prosa en español o inglés, código, datos estructurados, chino, japonés y coreano).
- El rango de Claude se contrasta con [ctok](https://github.com/sanderland/ctok), una reconstrucción no oficial del conteo de Claude adaptada a TypeScript. Es un control, no reemplaza al rango. Ver [`docs/CTOK.md`](docs/CTOK.md) y [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Desarrollo

Requiere Node 22 o superior.

```bash
npm install
npm run dev        # servidor local en http://localhost:5173/promptcalc/
npm test           # tests del motor y de la interfaz
npm run typecheck  # chequeo de tipos
npm run build      # compila a dist/
```

Para regenerar el vocabulario de ctok o comprobar el port contra la librería original hace falta Python 3.12 o superior (`pip install ctok==1.4.0 regex`):

```bash
python3 scripts/build-claude-vocab.py     # vocabulario y tablas de Unicode
python3 scripts/ctok-oracle.py fixture    # corpus de verificación versionado
```

## Estructura

```
src/engine/   tokenizadores, límites y catálogo (código puro, con tests)
src/ui/       interfaz en React
scripts/      generadores de datos y verificación de ctok (Python)
docs/         plan y decisiones
.github/      CI y despliegue a GitHub Pages
```

## Despliegue

Cada push a `main` corre tests, compila y publica en GitHub Pages con el workflow `deploy.yml`. La primera vez hay que activar **Settings, Pages, Source: GitHub Actions** en el repo.
