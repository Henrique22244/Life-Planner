import type { Diario, Habito } from '../base/tipos'

export const chaveDe = (h: Pick<Habito, 'id'>) => `habito:${h.id}`
const alvoDe = (h: Habito) => (h.alvo && h.alvo > 0 ? h.alvo : 1)
export const feito = (h: Habito, numero = 0) => numero >= alvoDe(h)
export const progresso = (h: Habito, numero = 0) => Math.max(0, Math.min(1, numero / alvoDe(h)))
/** Valor depois de um toque: soma um passo até ao alvo; se já estava feito, volta a zero. */
export const aoTocar = (h: Habito, numero = 0) => (feito(h, numero) ? 0 : Math.min(alvoDe(h), numero + (h.passo || alvoDe(h))))

/** Escreveu-se no diário nesse dia? */
export const escreveu = (d: Diario) => (d.chave === 'pensar' || d.chave.startsWith('bom')) && d.texto !== ''

/** Dias cumpridos de cada hábito (num hábito a evitar, os dias em que se falhou). */
export function diasFeitos(habitos: Habito[], diario: Iterable<Diario>, metas: { copos: number; sono: number }, comTreino: Set<string>): Map<string, string[]> {
  const m = new Map<string, string[]>(habitos.map((h) => [chaveDe(h), []]))
  const manuais = new Map(habitos.filter((h) => !h.ligacao).map((h) => [chaveDe(h), h]))
  const ligados = { agua: new Set<string>(), sono: new Set<string>(), diario: new Set<string>(), treino: comTreino }
  const leituras: Diario[] = []
  for (const d of diario) {
    const h = manuais.get(d.chave)
    if (h) { if (h.evitar ? d.numero === 1 : feito(h, d.numero)) m.get(d.chave)!.push(d.data) }
    else if (d.chave === 'agua') { if (d.numero >= metas.copos) ligados.agua.add(d.data) }
    else if (d.chave === 'sono') { if (d.numero >= metas.sono) ligados.sono.add(d.data) }
    else if (d.chave === 'leitura') leituras.push(d)
    else if (escreveu(d)) ligados.diario.add(d.data)
  }
  for (const h of habitos) {
    if (h.ligacao === 'leitura') m.set(chaveDe(h), leituras.filter((d) => feito(h, d.numero)).map((d) => d.data))
    else if (h.ligacao) m.set(chaveDe(h), [...ligados[h.ligacao]])
  }
  return m
}
