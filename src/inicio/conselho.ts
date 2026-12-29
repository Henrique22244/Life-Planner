import type { Diario, Habito } from '../base/tipos'
import { dispensado } from '../saude/folgas'
import { chaveDe, feito } from '../saude/regrasHabitos'

const MINIMO = 5
/** Percentagem de hábitos cumpridos nos dias com e sem o sono em dia. Sem dias que cheguem, não há conclusão. */
export function conselhoSono(diario: Diario[], habitos: Habito[], metaSono: number): { com: number; sem: number } | null {
  const meus = habitos.filter((h) => !h.evitar && !h.ligacao)
  const porChave = new Map(meus.map((h) => [chaveDe(h), h]))
  const sono = new Map<string, number>()
  const feitos = new Map<string, number>()
  for (const d of diario) {
    if (d.chave === 'sono') sono.set(d.data, d.numero)
    const h = porChave.get(d.chave)
    if (h && feito(h, d.numero) && !dispensado(h, d.data)) feitos.set(d.data, (feitos.get(d.data) ?? 0) + 1)
  }
  const grupos: { com: number[]; sem: number[] } = { com: [], sem: [] }
  const folgas = new Set(diario.filter((d) => d.chave === 'folga' && d.numero === 1).map((d) => d.data))
  for (const [dia, horas] of sono) {
    if (folgas.has(dia)) continue
    const total = meus.filter((h) => (!h.desde || h.desde <= dia) && !dispensado(h, dia)).length
    if (total) grupos[horas >= metaSono ? 'com' : 'sem'].push((feitos.get(dia) ?? 0) / total)
  }
  if (grupos.com.length < MINIMO || grupos.sem.length < MINIMO) return null
  const media = (l: number[]) => Math.round((100 * l.reduce((s, x) => s + x, 0)) / l.length)
  return { com: media(grupos.com), sem: media(grupos.sem) }
}
