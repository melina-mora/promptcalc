/** De dónde sale un dato. Se muestra en la interfaz como etiqueta. */
export type SourceType = 'oficial' | 'medido' | 'supuesto'

/** Un conteo exacto usa el tokenizador real; uno estimado se aproxima. */
export type CountMethod = 'exacto' | 'estimado'

export type Provider = 'openai' | 'anthropic'

export interface TokenCount {
  /** Cantidad de tokens del prompt (entrada). */
  tokens: number
  /** Cantidad de caracteres del prompt, tal como se contó. */
  chars: number
  method: CountMethod
  source: SourceType
  /** Identificador del tokenizador usado, por ejemplo `o200k_base`. */
  tokenizer: string
}
