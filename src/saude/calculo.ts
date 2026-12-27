import { iso } from '../base/datas'
import { soma } from '../base/numeros'
import type { ItemPlano, ItemTreino, Serie, Treino } from '../base/tipos'
import type { Exercicio } from './biblioteca'

export const terminados = (ts: Treino[]) => ts.filter((t) => t.fim).sort((a, b) => b.inicio.localeCompare(a.inicio))
export const diaTreino = (t: Treino) => iso(new Date(t.inicio))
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

/** Item de treino a partir de um plano, já com as cargas da última vez. */
export function itemDoPlano(p: ItemPlano, ts: Treino[]): ItemTreino {
  const antes = ultimaVez(ts, p.exercicioId).filter((s) => s.tipo !== 'Aquecimento')
  return {
    exercicioId: p.exercicioId,
    descanso: p.descanso,
    series: Array.from({ length: p.series }, (_, i) => ({ tipo: 'Normal', kg: antes[i]?.kg ?? antes.at(-1)?.kg ?? p.kg, reps: p.reps, feita: false })),
  }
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

const DIAS_RECUPERACAO = 4
const SERIES_FADIGA = 12
/** Dias que faltam para cada músculo treinado recuperar. */
export function diasAteRecuperar(ts: Treino[], bib: Map<string, Exercicio>, agora: number): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of terminados(ts)) {
    const faltam = Math.ceil(DIAS_RECUPERACAO - Math.max(0, agora - Date.parse(t.fim)) / 86_400_000)
    if (faltam <= 0) continue
    for (const i of t.itens) {
      const e = bib.get(i.exercicioId)
      if (!e || !seriesValidas(i).length) continue
      for (const s of [e.musculo, ...e.secundarios]) m.set(s, Math.max(m.get(s) ?? 0, faltam))
    }
  }
  return m
}

/**
 * Fadiga estimada por músculo, de 0 a 1: séries dos últimos 4 dias, que perdem peso
 * à medida que o tempo passa. 12 séries acabadas de fazer valem 1.
 */
export function fadiga(ts: Treino[], bib: Map<string, Exercicio>, agora: number): Map<string, number> {
  const m = new Map<string, number>()
  for (const t of terminados(ts)) {
    const dias = (agora - Date.parse(t.fim)) / 86_400_000
    if (dias >= DIAS_RECUPERACAO) break
    const peso = (1 - Math.max(0, dias) / DIAS_RECUPERACAO) / SERIES_FADIGA
    for (const i of t.itens) {
      const e = bib.get(i.exercicioId)
      if (!e) continue
      const n = seriesValidas(i).length * peso
      m.set(e.musculo, (m.get(e.musculo) ?? 0) + n)
      for (const s of e.secundarios) m.set(s, (m.get(s) ?? 0) + n / 2)
    }
  }
  for (const [k, v] of m) m.set(k, Math.min(1, v))
  return m
}
