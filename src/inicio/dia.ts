import { deIso, iso } from '../base/datas'
import type { Data, Marco, Tarefa, Viagem } from '../base/tipos'

export interface Parte { nome: string; feito: number; total: number }

export function partesDoDia(x: {
  dia: string; prioridades: { texto: string; feito: boolean; tarefaId?: string }[]; tarefas: Tarefa[]; habitos: [feitos: number, total: number]
  copos: number; metaCopos: number; sono: number | undefined; metaSono: number; treinouHoje: boolean; treinosSemana: number; alvoTreinos: number
}): Parte[] {
  const prioridades = x.prioridades.filter((p) => p.texto)
  const jaContadas = new Set(prioridades.map((p) => p.texto))
  const ligadas = new Set(prioridades.map((p) => p.tarefaId))
  const doDia = x.tarefas.filter((t) => t.prazo === x.dia && !jaContadas.has(t.titulo) && !ligadas.has(t.id))
  return [
    { nome: 'Tarefas', feito: prioridades.filter((p) => p.feito).length + doDia.filter((t) => t.estado === 'Feita').length, total: prioridades.length + doDia.length },
    { nome: 'Hábitos', feito: x.habitos[0], total: x.habitos[1] },
    { nome: 'Água', feito: Math.min(x.copos, x.metaCopos), total: x.metaCopos },
    { nome: 'Sono', feito: (x.sono ?? 0) >= x.metaSono ? 1 : 0, total: 1 },
    // Com a meta da semana cumprida, um dia de descanso não baixa o anel.
    { nome: 'Treino', feito: x.treinouHoje ? 1 : 0, total: x.treinouHoje || x.treinosSemana < x.alvoTreinos ? 1 : 0 },
  ].filter((p) => p.total > 0)
}
export const percentagem = (ps: Parte[]) => (ps.length ? Math.round((100 * ps.reduce((s, p) => s + p.feito / p.total, 0)) / ps.length) : 0)

/** Dia e mês de `data` na próxima vez que acontecem, a contar de `dia`. */
function proxima(data: string, dia: string): string {
  const ano = Number(dia.slice(0, 4))
  const em = (a: number) => { const d = `${a}-${data.slice(5)}`; return iso(deIso(d)) === d ? d : `${a}-02-28` }
  return em(ano) >= dia ? em(ano) : em(ano + 1)
}

export interface Chegada { id: string; titulo: string; dia: string; origem: 'data' | 'marco' | 'viagem' }

export function proximasDatas(dia: string, datas: Data[], marcos: Marco[], viagens: Viagem[]): Chegada[] {
  return [
    ...datas.map((d) => ({ id: d.id, titulo: d.titulo, dia: d.anual ? proxima(d.data, dia) : d.data, origem: 'data' as const })),
    ...marcos.filter((m) => !m.feito).map((m) => ({ id: m.id, titulo: m.titulo, dia: m.data, origem: 'marco' as const })),
    ...viagens.filter((v) => !v.visitada).map((v) => ({ id: v.id, titulo: v.nome, dia: v.inicio, origem: 'viagem' as const })),
  ].filter((x) => x.dia >= dia).sort((a, b) => a.dia.localeCompare(b.dia))
}
