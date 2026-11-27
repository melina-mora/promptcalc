import { countOpenAITokens } from '../engine'
import type { TokenCount } from '../engine'
import { useDebouncedCount } from './useDebouncedCount'
import type { AsyncCount } from './useDebouncedCount'

export type CountState = AsyncCount<TokenCount>

const EMPTY: TokenCount = {
  tokens: 0,
  chars: 0,
  method: 'exacto',
  source: 'oficial',
  tokenizer: 'o200k_base',
}

/** Cuenta tokens de OpenAI mientras el usuario escribe. */
export function useOpenAICount(text: string, retryKey = 0): CountState {
  return useDebouncedCount(text, retryKey, countOpenAITokens, EMPTY)
}
