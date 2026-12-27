import { hoje } from '../base/datas'
import { db, definicao, vivos } from '../base/db'
import { METAS_BASE, type Metas } from '../base/metas'
import type { Habito } from '../base/tipos'
import { uuidDe } from '../base/uuid'

/** Anterior a qualquer alteração feita à mão, que assim ganha sempre na sincronização. */
const HORA = '2026-12-27T00:00:00.000Z'
const simples = (s: string) => s.trim().toLowerCase()

/**
 * Acrescenta estes hábitos uma só vez: o id é fixo, por isso os dois aparelhos não os duplicam
 * e um que se apague não volta. Num aparelho ainda vazio espera-se pela importação dos dados.
 */
export async function juntarHabitosNovos(): Promise<void> {
  const { treinosAlvo } = { ...METAS_BASE, ...(await definicao<Partial<Metas>>('metas', {})) }
  const NOVOS: Pick<Habito, 'nome' | 'icone' | 'cor' | 'metaSemana' | 'ligacao'>[] = [
    { nome: 'Skin care matinal', icone: 'sol', cor: 'sol', metaSemana: 7 },
    { nome: 'Skin care noturna', icone: 'lua', cor: 'lilas', metaSemana: 7 },
    { nome: 'Treino', icone: 'haltere', cor: 'terra', metaSemana: Math.min(7, Math.max(1, treinosAlvo)), ligacao: 'treino' },
    { nome: 'Preparar agenda do dia seguinte', icone: 'caderno', cor: 'azul', metaSemana: 7 },
  ]
  await db.transaction('rw', db.habitos, db.tarefas, db.diario, db.movimentos, async () => {
    const usados = await Promise.all([db.habitos.count(), db.tarefas.count(), db.diario.count(), db.movimentos.count()])
    if (!usados.some(Boolean)) return
    const meus = await vivos('habitos')
    let ordem = Math.max(0, ...meus.map((h) => h.ordem))
    for (const n of NOVOS) {
      const id = uuidDe(`habitos:novo:${n.nome}`)
      if (await db.habitos.get(id)) continue
      if (meus.some((h) => simples(h.nome) === simples(n.nome) || (n.ligacao && h.ligacao === n.ligacao))) continue
      await db.habitos.add({ ...n, id, updatedAt: HORA, deletedAt: null, ordem: ++ordem, desde: hoje(), evitar: false })
    }
  })
}
