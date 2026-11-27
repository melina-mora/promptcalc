import type { AssumptionRow, SourceType } from '../engine'

const SOURCE_LABELS: Record<SourceType, { label: string; className: string; title: string }> = {
  oficial: { label: 'Oficial', className: 'badge badge-official', title: 'Sale de documentación o herramientas oficiales' },
  medido: { label: 'Medido', className: 'badge badge-exact', title: 'Lo medimos nosotros con la API real' },
  supuesto: { label: 'Supuesto', className: 'badge badge-assumption', title: 'Sale de mediciones públicas de terceros o de una elección nuestra' },
  tercero: { label: 'De terceros', className: 'badge badge-third', title: 'Lo calcula una herramienta de terceros, no oficial' },
}

export function AssumptionsTable({ rows }: { rows: AssumptionRow[] }) {
  return (
    <table className="assumptions" data-testid="assumptions">
      <caption className="sr-only">Supuestos usados en el cálculo</caption>
      <thead>
        <tr>
          <th scope="col">Supuesto</th>
          <th scope="col">Valor</th>
          <th scope="col">Origen</th>
          <th scope="col">Por qué</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const origin = SOURCE_LABELS[row.source]
          return (
            <tr key={row.id}>
              <th scope="row" data-label="Supuesto">
                {row.label}
              </th>
              <td data-label="Valor">{row.value}</td>
              <td data-label="Origen">
                <span className={origin.className} title={origin.title}>
                  {origin.label}
                </span>
              </td>
              <td data-label="Por qué">
                <details>
                  <summary>Ver cómo se eligió</summary>
                  <p>{row.basis}</p>
                  {row.sources.length > 0 && (
                    <ul>
                      {row.sources.map((s) => (
                        <li key={s.url}>
                          <a href={s.url} target="_blank" rel="noreferrer">
                            {s.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </details>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
