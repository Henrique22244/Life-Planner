import type { Diario } from '../base/tipos'

export const AREAS_VIDA = [['corpo', 'Corpo', 'terra'], ['mente', 'Mente', 'lilas'], ['dinheiro', 'Dinheiro', 'verde'], ['trabalho', 'Trabalho', 'azul'], ['amor', 'Amor', 'rosa'], ['familia', 'Família', 'sol'], ['lazer', 'Lazer', 'menta'], ['casa', 'Casa', 'ameixa']] as const

export function avaliacoes(diario: Iterable<Diario>): Map<string, { agora: number; antes: number | null }> {
  const m = new Map<string, { agora: number; antes: number | null }>()
  for (const d of [...diario].filter((x) => x.chave.startsWith('vida:') && x.numero > 0).sort((a, b) => a.data.localeCompare(b.data))) {
    const area = d.chave.slice(5)
    m.set(area, { agora: d.numero, antes: m.get(area)?.agora ?? null })
  }
  return m
}
/** Média das áreas já avaliadas, de 0 a 100. */
export const pontosVida = (m: Map<string, { agora: number }>) => (m.size ? Math.round((10 * [...m.values()].reduce((s, x) => s + x.agora, 0)) / m.size) : 0)
