import { describe, expect, it } from 'vitest'
import type { Diario, Habito } from '../base/tipos'
import { ceuDe, diasSeguidos, frasePontos, pontosPorDia, saudacao } from './pontos'

const reg = { updatedAt: '', deletedAt: null }
const h: Habito = { ...reg, id: 'a', nome: 'a', metaSemana: 7, ordem: 0, desde: '2027-01-02' }
const d = (data: string, chave: string, numero: number, texto = ''): Diario => ({ ...reg, id: data + chave, data, chave, numero, texto })
const METAS = { copos: 12, sono: 7 }

describe('pontos', () => {
  it('cada parte do dia vale o mesmo e os dias sem registos não têm pontos', () => {
    const p = pontosPorDia([d('2027-01-01', 'agua', 12), d('2027-01-01', 'sono', 7), d('2027-01-03', 'agua', 6), d('2027-01-03', 'habito:a', 1)], [h], METAS, new Set())
    expect(p.get('2027-01-01')).toBe(100) // o hábito só começou a 2 de janeiro
    expect(p.has('2027-01-02')).toBe(false)
    expect(p.get('2027-01-03')).toBe(50) // hábito 1, água 0,5, sono 0
  })
  it('um hábito ligado à água não conta duas vezes', () => {
    expect(pontosPorDia([d('2027-01-03', 'agua', 12)], [{ ...h, ligacao: 'agua' }], METAS, new Set()).get('2027-01-03')).toBe(50)
  })
  it('treinar soma, descansar não tira', () => {
    const base = [d('2027-01-03', 'agua', 12)]
    expect(pontosPorDia(base, [], METAS, new Set(['2027-01-03'])).get('2027-01-03')).toBe(67)
    expect(pontosPorDia(base, [], METAS, new Set()).get('2027-01-03')).toBe(50)
  })
  it('conta os dias seguidos com pelo menos metade dos pontos, sem partir a meio de hoje', () => {
    const p = new Map([['2027-01-01', 60], ['2027-01-02', 80], ['2027-01-03', 10]])
    expect(diasSeguidos(p, '2027-01-03')).toBe(2)
    expect(diasSeguidos(p, '2027-01-05')).toBe(0)
  })
  it('a frase acompanha o que falta', () => {
    expect([frasePontos(0, 5), frasePontos(40, 1), frasePontos(100, 0)]).toEqual(['O dia começa agora.', 'Falta 1 coisa hoje.', 'Tudo feito. O sol nasceu.'])
  })
})
describe('céu', () => {
  it('muda com a hora', () => {
    expect([3, 7, 12, 18, 22].map(ceuDe)).toEqual(['noite', 'amanhecer', 'dia', 'entardecer', 'noite'])
    expect([3, 7, 13, 21].map(saudacao)).toEqual(['Boa noite', 'Bom dia', 'Boa tarde', 'Boa noite'])
  })
})

describe('folgas e pausas nos pontos', () => {
  const habito = { ...h, desde: '2027-01-01' }
  const agua = d('2027-01-03', 'agua', 12)
  it('num dia de folga ou em pausa o hábito por fazer não tira pontos', () => {
    expect(pontosPorDia([agua], [habito], METAS, new Set()).get('2027-01-03')).toBe(33)
    expect(pontosPorDia([agua, d('2027-01-03', 'folga', 1)], [habito], METAS, new Set()).get('2027-01-03')).toBe(50)
    expect(pontosPorDia([agua], [{ ...habito, pausas: [{ de: '2027-01-02', ate: '' }] }], METAS, new Set()).get('2027-01-03')).toBe(50)
  })
  it('num dia em que o hábito não calha, também não', () => {
    const tres = { ...habito, cada: { dias: 3, de: '2027-01-01' } }
    expect(pontosPorDia([agua], [tres], METAS, new Set()).get('2027-01-03')).toBe(50)
    expect(pontosPorDia([d('2027-01-04', 'agua', 12)], [tres], METAS, new Set()).get('2027-01-04')).toBe(33)
  })
  it('um dia só com a folga marcada não entra na média, e não parte os dias seguidos', () => {
    expect(pontosPorDia([d('2027-01-03', 'folga', 1)], [habito], METAS, new Set()).size).toBe(0)
    const p = new Map([['2027-01-01', 60], ['2027-01-03', 80]])
    expect(diasSeguidos(p, '2027-01-03', new Set(['2027-01-02']))).toBe(2)
  })
})
