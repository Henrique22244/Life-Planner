import { iso } from '../base/datas'
import { soma } from '../base/numeros'
import type { ItemPlano, ItemTreino, Serie, Treino } from '../base/tipos'
import type { Exercicio } from './biblioteca'
import { diasDe } from './recuperacao'

export const terminados = (ts: Treino[]) => ts.filter((t) => t.fim).sort((a, b) => b.inicio.localeCompare(a.inicio))
export const diaTreino = (t: Treino) => iso(new Date(t.inicio))
export const horaTreino = (t: Treino) => new Date(t.inicio).toTimeString().slice(0, 5)
export const segundos = (t: Treino, agora: number) => ((t.fim ? Date.parse(t.fim) : agora) - Date.parse(t.inicio)) / 1000

/** Séries que contam: feitas e sem ser aquecimento. */
export const seriesValidas = (i: ItemTreino) => i.series.filter((s) => s.feita && s.tipo !== 'Aquecimento')
export const volume = (t: Treino) => soma(t.itens, (i) => soma(seriesValidas(i), (s) => s.kg * s.reps))
export const totalSeries = (t: Treino) => soma(t.itens, (i) => seriesValidas(i).length)

/** Séries feitas na última vez que este exercício entrou num treino terminado. */
export function ultimaVez(ts: Treino[], exercicioId: string): Serie[] {
  for (const t of terminados(ts)) {
    const feitas = t.itens.filter((i) => i.exercicioId === exercicioId).flatMap((i) => i.series.filter((s) => s.feita))
    if (feitas.length) return feitas
  }
  return []
}

const aquece = (s: Serie) => s.tipo === 'Aquecimento'

/** Série da última vez que corresponde à série `j`. O aquecimento só se compara com aquecimento. */
export function anterior(antes: Serie[], series: Serie[], j: number): Serie | undefined {
  const igual = (s: Serie) => aquece(s) === aquece(series[j]!)
  return antes.filter(igual)[series.slice(0, j).filter(igual).length]
}

/** O mesmo exercício por fazer, com a carga e as repetições da última vez em cada série. */
export function repetirItem(item: ItemTreino, ts: Treino[]): ItemTreino {
  const antes = ultimaVez(ts, item.exercicioId)
  return {
    ...item,
    series: item.series.map((s, j) => {
      const a = anterior(antes, item.series, j) ?? antes.findLast((x) => aquece(x) === aquece(s)) ?? s
      return { tipo: s.tipo, kg: a.kg, reps: a.reps, feita: false }
    }),
  }
}

/** Exercícios de um treino feito, para o guardar como plano. */
export const itensDoTreino = (t: Treino): ItemPlano[] => t.itens.flatMap((i) => {
  const series = seriesValidas(i)
  return series.length ? [{ exercicioId: i.exercicioId, series: series.length, reps: series[0]!.reps, kg: series[0]!.kg, descanso: i.descanso }] : []
})

export const minutosTreino = (t: Treino, agora: number) => Math.max(1, Math.round(segundos(t, agora) / 60))

/** Novo início e fim de um treino. O que não mudou fica como estava, com os segundos. */
export function acertarTempo(t: Treino, data: string, hora: string, minutos: number, agora: number): { inicio: string; fim: string } {
  const mudou = data !== diaTreino(t) || hora !== horaTreino(t)
  const inicio = mudou ? Date.parse(`${data}T${hora}`) : Date.parse(t.inicio)
  if (Number.isNaN(inicio)) throw new Error('Escolhe o dia e a hora de início.')
  if (inicio > agora) throw new Error('O início não pode ser no futuro.')
  if (minutos < 1 || minutos > 1440) throw new Error('A duração tem de estar entre 1 minuto e 24 horas (1440 minutos).')
  const dura = minutos === minutosTreino(t, agora) ? segundos(t, agora) * 1000 : minutos * 60_000
  return { inicio: new Date(inicio).toISOString(), fim: new Date(inicio + dura).toISOString() }
}

export const cargaMaxima = (t: Treino, exercicioId: string) =>
  Math.max(0, ...t.itens.filter((i) => i.exercicioId === exercicioId).flatMap((i) => seriesValidas(i).map((s) => s.kg)))

/** Exercícios em que este treino bateu a carga máxima de todos os anteriores. */
export function recordes(ts: Treino[], t: Treino): { exercicioId: string; kg: number }[] {
  const antes = terminados(ts).filter((x) => x.id !== t.id && x.inicio < t.inicio)
  return [...new Set(t.itens.map((i) => i.exercicioId))].flatMap((exercicioId) => {
    const kg = cargaMaxima(t, exercicioId)
    const melhor = Math.max(0, ...antes.map((x) => cargaMaxima(x, exercicioId)))
    return melhor > 0 && kg > melhor ? [{ exercicioId, kg }] : []
  })
}

/** Item de treino a partir de um plano, já com as cargas e as repetições da última vez. */
export function itemDoPlano(p: ItemPlano, ts: Treino[]): ItemTreino {
  return repetirItem({ exercicioId: p.exercicioId, descanso: p.descanso, series: Array.from({ length: p.series }, () => ({ tipo: 'Normal', kg: p.kg, reps: p.reps, feita: false })) }, ts)
}

/** Séries por músculo desde uma data. Os músculos secundários contam metade. */
export function seriesPorMusculo(ts: Treino[], bib: Map<string, Exercicio>, desde: string): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of terminados(ts)) {
    if (diaTreino(t) < desde) continue
    for (const i of t.itens) {
      const e = bib.get(i.exercicioId)
      const n = seriesValidas(i).length
      if (!e || !n) continue
      m.set(e.musculo, (m.get(e.musculo) ?? 0) + n)
      for (const s of e.secundarios) m.set(s, (m.get(s) ?? 0) + n / 2)
    }
  }
  return m
}

const SERIES_FADIGA = 12
/** Dias que faltam para cada músculo treinado recuperar. */
export function diasAteRecuperar(ts: Treino[], bib: Map<string, Exercicio>, agora: number): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of terminados(ts)) {
    const passaram = Math.max(0, agora - Date.parse(t.fim)) / 86_400_000
    for (const i of t.itens) {
      const e = bib.get(i.exercicioId)
      if (!e || !seriesValidas(i).length) continue
      for (const s of [e.musculo, ...e.secundarios]) {
        const faltam = Math.ceil(diasDe(s) - passaram)
        if (faltam > 0) m.set(s, Math.max(m.get(s) ?? 0, faltam))
      }
    }
  }
  return m
}

/**
 * Fadiga estimada por músculo, de 0 a 1: séries recentes, que perdem peso à medida
 * que o tempo passa, até ao fim da recuperação de cada músculo. 12 séries acabadas de fazer valem 1.
 */
export function fadiga(ts: Treino[], bib: Map<string, Exercicio>, agora: number): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of terminados(ts)) {
    const dias = Math.max(0, agora - Date.parse(t.fim)) / 86_400_000
    for (const i of t.itens) {
      const e = bib.get(i.exercicioId)
      if (!e) continue
      const n = seriesValidas(i).length / SERIES_FADIGA
      const juntar = (s: string, v: number) => { if (dias < diasDe(s)) m.set(s, (m.get(s) ?? 0) + v * (1 - dias / diasDe(s))) }
      juntar(e.musculo, n)
      for (const s of e.secundarios) juntar(s, n / 2)
    }
  }
  for (const [k, v] of m) m.set(k, Math.min(1, v))
  return m
}
