# Prompt Calculator

Herramienta educativa y gratuita para entender cuántos tokens gasta un prompt en modelos de OpenAI y Claude.

**Sitio:** https://melina-mora.github.io/promptcalc/

## Estado

Incremento 1 de 7: esqueleto desplegado, con conteo **exacto** de tokens de entrada para OpenAI (tokenizador `o200k_base`). Claude, esfuerzo, costos y actualización diaria de datos llegan en los próximos incrementos. El plan completo está en [`docs/PLAN.md`](docs/PLAN.md).

## Cómo se calcula

- El texto se procesa en tu navegador. No se envía a ningún servidor.
- Cada dato lleva una etiqueta de origen: **Oficial** (documentación o herramienta oficial), **Medido** (medido contra una API real) o **Supuesto** (criterio propio documentado).
- Con OpenAI el conteo es exacto. Anthropic no publica su tokenizador, así que para Claude se va a mostrar un rango estimado.

## Desarrollo

Requiere Node 22 o superior.

```bash
npm install
npm run dev        # servidor local en http://localhost:5173/promptcalc/
npm test           # tests del motor y de la interfaz
npm run typecheck  # chequeo de tipos
npm run build      # compila a dist/
```

## Estructura

```
src/engine/   tokenizadores, límites y catálogo (código puro, con tests)
src/ui/       interfaz en React
docs/         plan y decisiones
.github/      CI y despliegue a GitHub Pages
```

## Despliegue

Cada push a `main` corre tests, compila y publica en GitHub Pages con el workflow `deploy.yml`. La primera vez hay que activar **Settings, Pages, Source: GitHub Actions** en el repo.
