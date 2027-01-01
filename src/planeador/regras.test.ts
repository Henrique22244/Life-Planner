import { describe, expect, it } from 'vitest'
import type { Objetivo, Tarefa } from '../base/tipos'
import { dentroDoPrazo, partidaDe, progresso, resumoDoDia, valorAtual, type Fontes } from './regras'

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

describe('filtro por data limite', () => {
  const ts = [t('atrasada', '2027-01-01', 'Média'), t('hoje', DIA, 'Média'), t('1', '2027-01-05', 'Média'), t('3', '2027-01-07', 'Média'),
    t('5', '2027-01-09', 'Média'), t('7', '2027-01-11', 'Média'), t('30', '2027-02-03', 'Média'), t('31', '2027-02-04', 'Média'), t('sem prazo', '', 'Média')]
  const nomes = (dias: number) => ts.filter((x) => dentroDoPrazo(x, DIA, dias)).map((x) => x.titulo)
  it('inclui o último dia e as atrasadas, e deixa de fora as que não têm prazo', () => {
    expect(nomes(1)).toEqual(['atrasada', 'hoje', '1'])
    expect(nomes(3)).toEqual(['atrasada', 'hoje', '1', '3'])
    expect(nomes(5)).toEqual(['atrasada', 'hoje', '1', '3', '5'])
    expect(nomes(7)).toEqual(['atrasada', 'hoje', '1', '3', '5', '7'])
    expect(nomes(30)).toEqual(['atrasada', 'hoje', '1', '3', '5', '7', '30'])
  })
})

describe('objetivos', () => {
  const o = (x: Partial<Objetivo>): Objetivo => ({
    id: 'o', updatedAt: '', deletedAt: null, titulo: '', area: '', ano: 2027, trimestre: 0, prazo: '', estado: 'Aceite', comoSei: '',
    fonte: 'manual', partida: 0, alvo: 100, unidade: '', valorManual: 0, ...x,
  })
  const fontes: Fontes = { atual: (f) => (f === 'patrimonio' ? 50_000 : f === 'peso' ? 99 : null), final: () => null }
  it('os financeiros leem o património', () => {
    expect(progresso(o({ fonte: 'patrimonio', partida: 40_000, alvo: 60_000 }), fontes)).toBe(0.5)
  })
  it('parte do valor final do ano anterior, e da partida escrita se ele faltar', () => {
    const fecho: Fontes = { ...fontes, final: (f, ano) => (f === 'patrimonio' && ano === 2026 ? 45_000 : null) }
    const p = o({ fonte: 'patrimonio', partida: 40_000, alvo: 65_000 })
    expect(partidaDe(p, fecho)).toBe(45_000)
    expect(progresso(p, fecho)).toBe(0.25)
    expect(partidaDe({ ...p, ano: 2028 }, fecho)).toBe(40_000)
    expect(partidaDe(o({ partida: 3 }), fecho)).toBe(3)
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
