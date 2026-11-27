export function ClaudeSoon() {
  return (
    <section className="panel result soon" aria-labelledby="claude-title">
      <header className="result-head">
        <h2 id="claude-title" className="panel-title">
          Claude
        </h2>
        <span className="badges">
          <span className="badge badge-soon">Próximamente</span>
        </span>
      </header>
      <p>
        Anthropic no publica su tokenizador, así que no se puede contar de forma exacta en el navegador. En el próximo incremento
        vamos a mostrar un <strong>rango estimado</strong>, claramente marcado como estimado.
      </p>
      <p className="hint">
        Dato curioso: según Anthropic, sus modelos más nuevos generan cerca de un 30% más de tokens que los anteriores para el
        mismo texto.
      </p>
    </section>
  )
}
