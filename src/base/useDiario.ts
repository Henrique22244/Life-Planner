import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import type { Diario } from './tipos'

const VAZIO: Diario[] = []
/** Valores do diário entre duas datas (inclusive). */
export const useDiarioEntre = (de: string, ate: string): Diario[] =>
  useLiveQuery(() => db.diario.where('data').between(de, ate, true, true).filter((d) => !d.deletedAt).toArray(), [de, ate]) ?? VAZIO

export function useDiario(data: string): Map<string, Diario> {
  return new Map(useDiarioEntre(data, data).map((d) => [d.chave, d]))
}
