import type { Diario, Habito } from '../base/tipos'
import { dispensado } from '../saude/folgas'
import { sequencia } from '../saude/sequencias'
import { chaveDe, feito } from '../saude/regrasHabitos'
import { partesDoDia, percentagem } from './dia'

const PRIORIDADES = ['prioridade1', 'prioridade2', 'prioridade3']

/** Pontuação (0 a 100) de cada dia com registos. Um dia sem treino não perde pontos por isso. */
export function pontosPorDia(diario: Iterable<Diario>, habitos: Habito[], metas: { copos: number; sono: number }, comTreino: Set<string>): Map<string, number> {
  const dias = new Map<string, Map<string, Diario>>()
  const folgas = new Set<string>()
  for (const d of diario) {
    // A folga não é um registo do dia: sozinha, não dá pontos nem os tira.
    if (d.chave === 'folga') {
      if (d.numero === 1) folgas.add(d.data)
      continue
    }
    let m = dias.get(d.data)
    if (!m) dias.set(d.data, (m = new Map()))
    m.set(d.chave, d)
  }
  const manuais = habitos.filter((h) => !h.evitar && !h.ligacao)
  const pontos = new Map<string, number>()
  for (const [dia, m] of dias) {
    const meus = manuais.filter((h) => (!h.desde || h.desde <= dia) && (feito(h, m.get(chaveDe(h))?.numero) || !(folgas.has(dia) || dispensado(h, dia))))
    pontos.set(dia, percentagem(partesDoDia({
      dia, tarefas: [], prioridades: PRIORIDADES.map((c) => ({ texto: m.get(c)?.texto ?? '', feito: m.get(c)?.numero === 1 })),
      habitos: [meus.filter((h) => feito(h, m.get(chaveDe(h))?.numero)).length, meus.length],
      copos: m.get('agua')?.numero ?? 0, metaCopos: metas.copos, sono: m.get('sono')?.numero, metaSono: metas.sono,
      treinouHoje: comTreino.has(dia), treinosSemana: 1, alvoTreinos: 1,
    })))
  }
  return pontos
}

/** Dias seguidos com 50 pontos ou mais. */
export const diasSeguidos = (pontos: Map<string, number>, hoje: string, folgas = new Set<string>()) => sequencia([...pontos].filter(([, p]) => p >= 50).map(([d]) => d), 7, hoje, (d) => folgas.has(d)).atual

export function frasePontos(pontos: number, faltam: number): string {
  if (pontos >= 100) return 'Tudo feito. O sol nasceu.'
  if (pontos === 0) return 'O dia começa agora.'
  return faltam === 1 ? 'Falta 1 coisa hoje.' : `Faltam ${faltam} coisas hoje.`
}

export type Ceu = 'amanhecer' | 'dia' | 'entardecer' | 'noite'
export const ceuDe = (hora: number): Ceu => (hora >= 6 && hora < 9 ? 'amanhecer' : hora >= 9 && hora < 17 ? 'dia' : hora >= 17 && hora < 20 ? 'entardecer' : 'noite')
export const saudacao = (hora: number) => (hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 20 ? 'Boa tarde' : 'Boa noite')
