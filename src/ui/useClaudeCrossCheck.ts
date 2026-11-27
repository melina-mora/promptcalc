import { countClaudeCrossCheck, emptyCrossCheck } from '../engine'
import type { ClaudeCrossCheck } from '../engine'
import { useDebouncedCount } from './useDebouncedCount'
import type { AsyncCount } from './useDebouncedCount'

export type CrossCheckState = AsyncCount<ClaudeCrossCheck>

const EMPTY = emptyCrossCheck()

/** Cuenta los tokens de Claude con ctok (control cruzado) mientras el usuario escribe. */
export function useClaudeCrossCheck(text: string, retryKey = 0): CrossCheckState {
  return useDebouncedCount(text, retryKey, countClaudeCrossCheck, EMPTY)
}
