import { useLiveQuery } from 'dexie-react-hooks'
import { definicao } from './db'

/** Metas pessoais, editáveis em Definições. */
export interface Metas {
  sono: number
  copos: number
  treinosAlvo: number
  treinosMin: number
  foco: number
  focoCasamento: number
  ecra: number
}
export const METAS_BASE: Metas = { sono: 7, copos: 12, treinosAlvo: 6, treinosMin: 4, foco: 52, focoCasamento: 45, ecra: 2 }

export function useDefinicao<V>(chave: string, base: V): V {
  return useLiveQuery(() => definicao(chave, base), [chave]) ?? base
}
export const useMetas = (): Metas => ({ ...METAS_BASE, ...useDefinicao<Partial<Metas>>('metas', METAS_BASE) })
