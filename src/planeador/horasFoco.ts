import { diasDaSemana } from '../base/datas'
import { apagar, guardarDiario } from '../base/db'
import { soma } from '../base/numeros'
import type { Diario } from '../base/tipos'
import { uuidDe } from '../base/uuid'

/** Horas de foco registadas em cada dia. */
export const focoPorDia = (diario: Diario[]) => new Map(diario.filter((d) => d.chave === 'foco').map((d) => [d.data, d.numero]))

/** Soma dos dias preenchidos. Sem nenhum, vale o total que antes se escrevia à semana. */
export function focoDaSemana(inicio: string, porDia: Map<string, number>, antigo: number | null | undefined): number | null {
  const dias = diasDaSemana(inicio).filter((d) => porDia.has(d))
  return dias.length ? soma(dias, (d) => porDia.get(d)!) : antigo ?? null
}

export const horasValidas = (h: number) => h >= 0 && h <= 24

/** Vazio apaga o registo: um dia por preencher não é o mesmo que 0 horas. */
export const guardarFoco = (data: string, horas: number | null) =>
  horas === null ? apagar('diario', uuidDe(`diario:${data}|foco`)) : guardarDiario(data, 'foco', { numero: horas })
