/** De dónde sale un dato. Se muestra en la interfaz como etiqueta. */
export type SourceType = 'oficial' | 'medido' | 'supuesto' | 'tercero'

/** Un conteo exacto usa el tokenizador real; uno estimado se aproxima; uno reconstruido lo imita sin ser oficial. */
export type CountMethod = 'exacto' | 'estimado' | 'reconstruido'

export type Provider = 'openai' | 'anthropic'

/** Tipos de contenido que cambian cuántos tokens genera cada tokenizador. */
export type ContentType = 'prosa-es' | 'prosa-en' | 'codigo' | 'datos' | 'cjk'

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

export interface SourceRef {
  label: string
  url: string
}

/** Razón entre los tokens de Claude y los de o200k_base para un tipo de contenido. */
export interface ClaudeRatio {
  min: number
  typical: number
  max: number
  /** Qué tan respaldada está la razón: cuántas mediciones públicas la sustentan. */
  confidence: 'media' | 'baja'
  /** Explicación breve de cómo se eligieron los tres valores. */
  basis: string
  sources: SourceRef[]
}

export interface TokenEstimate {
  min: number
  typical: number
  max: number
  chars: number
  contentType: ContentType
  ratio: ClaudeRatio
  method: 'estimado'
  source: 'supuesto'
  tokenizer: string
}
