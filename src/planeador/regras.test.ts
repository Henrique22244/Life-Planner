import { describe, expect, it } from 'vitest'
import type { Objetivo, Tarefa } from '../base/tipos'
import { progresso, resumoDoDia, valorAtual } from './regras'

const t = (titulo: string, prazo: string, prioridade: Tarefa['prioridade'], estado: Tarefa['estado'] = 'Por fazer'): Tarefa =>
  ({ id: titulo, updatedAt: '', deletedAt: null, titulo, prazo, prioridade, estado, categoria: '', notas: '' })
const DIA = '2027-01-04'

describe('resumo do dia', () => {
  const r = resumoDoDia([
    t('velha', '2026-09-24', 'Alta'), t('ontem', '2027-01-03', 'Alta'), t('exame', '2027-01-05', 'Extrema'),
    t('longe', '2027-03-01', 'Média'), t('sem prazo', '', 'Alta'), t('feita', '2027-01-04', 'Extrema', 'Feita'),
  ], DIA)
  it('separa atrasadas e próximas e ignora as feitas', () => {
    expect(r.atrasadas.map((x) => x.titulo)).toEqual(['velha', 'ontem'])
    expect(r.proximas.map((x) => x.titulo)).toEqual(['exame'])
  })
  it('sugere 3, com o que é urgente à frente do que está atrasado há meses', () => {
    expect(r.sugestoes.map((x) => x.titulo)).toEqual(['exame', 'ontem', 'velha'])
  })
})

describe('objetivos', () => {
  const o = (x: Partial<Objetivo>): Objetivo => ({
    id: 'o', updatedAt: '', deletedAt: null, titulo: '', area: '', ano: 2027, trimestre: 0, prazo: '', estado: 'Aceite', comoSei: '',
    fonte: 'manual', partida: 0, alvo: 100, unidade: '', valorManual: 0, ...x,
  })
  const fontes = (f: string) => (f === 'patrimonio' ? 50_000 : f === 'peso' ? 99 : null)
  it('os financeiros leem o património', () => {
    expect(progresso(o({ fonte: 'patrimonio', partida: 40_000, alvo: 60_000 }), fontes)).toBe(0.5)
  })
  it('os de saúde que descem também avançam', () => {
    expect(progresso(o({ fonte: 'peso', partida: 102, alvo: 92 }), fontes)).toBeCloseTo(0.3)
  })
  it('sem dados fica a zero, e feito fica completo', () => {
    expect(valorAtual(o({ fonte: 'cintura' }), fontes)).toBeNull()
    expect(progresso(o({ fonte: 'cintura' }), fontes)).toBe(0)
    expect(progresso(o({ estado: 'Feito' }), fontes)).toBe(1)
  })
})
