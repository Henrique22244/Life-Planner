import { describe, expect, it } from 'vitest'
import type { Diario, Habito } from '../base/tipos'
import { aoTocar, diasFeitos, feito, progresso } from './regrasHabitos'

const reg = { updatedAt: '', deletedAt: null }
const h = (id: string, extra: Partial<Habito> = {}): Habito => ({ ...reg, id, nome: id, metaSemana: 7, ordem: 0, ...extra })
const d = (data: string, chave: string, numero: number, texto = ''): Diario => ({ ...reg, id: data + chave, data, chave, numero, texto })
const METAS = { copos: 12, sono: 7 }

describe('hábitos com quantidade', () => {
  const ler = h('ler', { alvo: 20, passo: 10, unidade: 'páginas' })
  it('só fica feito quando chega ao alvo', () => {
    expect([feito(ler, 0), feito(ler, 10), feito(ler, 20), feito(ler, 25)]).toEqual([false, false, true, true])
    expect(progresso(ler, 10)).toBe(0.5)
    expect(progresso(ler, 40)).toBe(1)
  })
  it('cada toque soma um passo, e tocar num hábito feito volta a zero', () => {
    expect(aoTocar(ler, 0)).toBe(10)
    expect(aoTocar(ler, 15)).toBe(20)
    expect(aoTocar(ler, 20)).toBe(0)
  })
  it('sem alvo continua a ser sim ou não, como os que já existiam', () => {
    expect([feito(h('x'), 1), aoTocar(h('x'), 0), aoTocar(h('x'), 1)]).toEqual([true, 1, 0])
  })
})

describe('dias feitos', () => {
  it('junta os marcados à mão e os que vêm da água, do sono, dos treinos e do diário', () => {
    const habitos = [h('a'), h('ler', { alvo: 20 }), h('agua', { ligacao: 'agua' }), h('sono', { ligacao: 'sono' }), h('treino', { ligacao: 'treino' }), h('diario', { ligacao: 'diario' })]
    const diario = [
      d('2027-01-01', 'habito:a', 1), d('2027-01-02', 'habito:a', 0), d('2027-01-01', 'habito:ler', 10), d('2027-01-02', 'habito:ler', 20),
      d('2027-01-01', 'agua', 12), d('2027-01-02', 'agua', 11), d('2027-01-01', 'sono', 6), d('2027-01-02', 'sono', 7), d('2027-01-02', 'pensar', 0, 'Bom dia'), d('2027-01-03', 'pensar', 0, ''),
    ]
    const m = diasFeitos(habitos, diario, METAS, new Set(['2027-01-02']))
    expect(Object.fromEntries(m)).toEqual({ 'habito:a': ['2027-01-01'], 'habito:ler': ['2027-01-02'], 'habito:agua': ['2027-01-01'], 'habito:sono': ['2027-01-02'], 'habito:treino': ['2027-01-02'], 'habito:diario': ['2027-01-02'] })
  })
  it('a leitura cumpre-se com as páginas do dia, pelo alvo de cada hábito', () => {
    const diario = [d('2027-01-01', 'leitura', 10), d('2027-01-02', 'leitura', 25), d('2027-01-03', 'leitura', 0)]
    const m = diasFeitos([h('vinte', { ligacao: 'leitura', alvo: 20 }), h('algo', { ligacao: 'leitura' })], diario, METAS, new Set())
    expect([m.get('habito:vinte'), m.get('habito:algo')]).toEqual([['2027-01-02'], ['2027-01-01', '2027-01-02']])
  })
  it('num hábito a evitar guarda os dias em que se falhou', () => {
    expect(diasFeitos([h('e', { evitar: true })], [d('2027-01-01', 'habito:e', 1), d('2027-01-02', 'habito:e', 0)], METAS, new Set()).get('habito:e')).toEqual(['2027-01-01'])
  })
})
