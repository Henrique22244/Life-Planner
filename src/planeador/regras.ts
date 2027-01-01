import { diasEntre } from '../base/datas'
import type { FonteObjetivo, Objetivo, Prioridade, Tarefa } from '../base/tipos'

export const PRIORIDADES: Prioridade[] = ['Extrema', 'Alta', 'Média', 'Baixa']
const PESO: Record<Prioridade, number> = { Extrema: 8, Alta: 6, Média: 3, Baixa: 1 }

export const abertas = (ts: Tarefa[]) => ts.filter((t) => t.estado !== 'Feita')

/** Prazos primeiro, sem prazo no fim; dentro do mesmo dia, a prioridade mais alta. */
export const porPrazo = (a: Tarefa, b: Tarefa) =>
  (a.prazo || '9999').localeCompare(b.prazo || '9999') || PRIORIDADES.indexOf(a.prioridade) - PRIORIDADES.indexOf(b.prioridade)

/** Filtros por data limite, em dias a contar de hoje. */
export const PRAZOS: [dias: number, nome: string][] = [[1, '1 dia'], [3, '3 dias'], [5, '5 dias'], [7, '1 semana'], [30, '1 mês']]
/** A data limite é daqui a, no máximo, `dias`? As atrasadas contam: continuam por fazer. */
export const dentroDoPrazo = (t: Tarefa, dia: string, dias: number) => !!t.prazo && diasEntre(dia, t.prazo) <= dias

function urgencia(prazo: string, dia: string): number {
  if (!prazo) return 0
  const n = diasEntre(dia, prazo)
  if (n < -7) return 1 // atrasada há muito: já não é o que decide o dia
  if (n < 0) return 6
  if (n <= 2) return 7
  if (n <= 7) return 4
  return 1
}
export const pontos = (t: Tarefa, dia: string) => PESO[t.prioridade] + urgencia(t.prazo, dia)

export interface ResumoDia {
  atrasadas: Tarefa[]
  proximas: Tarefa[]
  sugestoes: Tarefa[]
}
/** O resumo que a app mostra ao abrir. Só regras: prazo e prioridade. */
export function resumoDoDia(tarefas: Tarefa[], dia: string): ResumoDia {
  const ts = abertas(tarefas)
  const comPrazo = ts.filter((t) => t.prazo).sort(porPrazo)
  return {
    atrasadas: comPrazo.filter((t) => t.prazo < dia),
    proximas: comPrazo.filter((t) => t.prazo >= dia && diasEntre(dia, t.prazo) <= 7),
    sugestoes: [...ts].sort((a, b) => pontos(b, dia) - pontos(a, dia) || porPrazo(a, b)).slice(0, 3),
  }
}

/** Valores que os objetivos vão buscar às outras áreas. */
export interface Fontes {
  atual: (fonte: Exclude<FonteObjetivo, 'manual'>, ano: number, trimestre: number) => number | null
  /** Valor com que um ano fechou; null quando não há ou quando a fonte conta do zero em cada ano. */
  final: (fonte: Exclude<FonteObjetivo, 'manual'>, ano: number) => number | null
}

export function valorAtual(o: Objetivo, fontes: Fontes): number | null {
  return o.fonte === 'manual' ? o.valorManual : fontes.atual(o.fonte, o.ano, o.trimestre)
}
/** Um objetivo parte do valor final do ano anterior; a partida escrita só serve quando não o há. */
export function partidaDe(o: Objetivo, fontes: Fontes): number {
  return (o.fonte === 'manual' ? null : fontes.final(o.fonte, o.ano - 1)) ?? o.partida
}
/** De 0 a 1. Funciona para objetivos a subir (património) e a descer (peso). */
export function progresso(o: Objetivo, fontes: Fontes): number {
  if (o.estado === 'Feito') return 1
  const v = valorAtual(o, fontes)
  const partida = partidaDe(o, fontes)
  if (v === null || o.alvo === partida) return 0
  return Math.max(0, Math.min(1, (v - partida) / (o.alvo - partida)))
}
