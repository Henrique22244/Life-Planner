import { liveQuery } from 'dexie'
import { useSyncExternalStore } from 'react'
import { hoje } from './datas'
import { db } from './db'
import type { Diario } from './tipos'

interface Historico { antes: Diario[]; agora: Diario[]; pronto: boolean }
let estado: Historico = { antes: [], agora: [], pronto: false }
let ligado = false
const ouvintes = new Set<() => void>()

/** Todo o diário, lido uma só vez para a app inteira. Marcar algo hoje volta a ler só o dia de hoje. */
function ouvir(f: () => void) {
  ouvintes.add(f)
  if (!ligado) {
    ligado = true
    const dia = hoje()
    const chegou = new Set<string>()
    const ler = (parte: 'antes' | 'agora') => (linhas: Diario[]) => {
      chegou.add(parte)
      estado = { ...estado, [parte]: linhas.filter((d) => !d.deletedAt), pronto: chegou.size === 2 }
      ouvintes.forEach((o) => o())
    }
    // Dois intervalos seguidos leem-se em bloco; com notEqual() o Dexie iria registo a registo, muito mais lento.
    liveQuery(() => db.diario.where('data').below(dia).toArray()).subscribe(ler('antes'))
    liveQuery(() => db.diario.where('data').aboveOrEqual(dia).toArray()).subscribe(ler('agora'))
  }
  return () => ouvintes.delete(f)
}
/** Começa a ler enquanto se escreve o PIN, para o Início abrir já preenchido. */
export const adiantarHistorico = () => { ouvir(() => {}) }
export const useHistorico = () => useSyncExternalStore(ouvir, () => estado)
