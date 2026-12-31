import { criar, db } from '../base/db'
import type { Mes } from '../base/tipos'
import { uuidDe } from '../base/uuid'
import { comValores, type DadosFinancas } from './calculo'

export type Mudanca = Partial<Pick<Mes, 'conta' | 'patrimonioManual' | 'notas'>> & { valores?: Record<string, number | null> }

/** Guarda só o que vem na mudança, a partir do que está gravado: dois valores seguidos não se anulam. */
export const guardarMes = (d: DadosFinancas, mes: string, recente: boolean, { valores = {}, ...resto }: Mudanca) =>
  db.transaction('rw', db.meses, async () => {
    const lido = await db.meses.get(uuidDe(`meses:${mes}`))
    const atual = lido && !lido.deletedAt ? lido : undefined
    await criar('meses', {
      mes, conta: atual?.conta ?? null, patrimonioManual: atual?.patrimonioManual ?? null, notas: atual?.notas ?? '',
      ...resto, ...comValores(d, valores, atual, recente),
    }, mes)
  })
