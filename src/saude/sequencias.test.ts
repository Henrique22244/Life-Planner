import { describe, expect, it } from 'vitest'
import { semFalhar, sequencia } from './sequencias'

const HOJE = '2026-12-27' // domingo

describe('sequências de hábitos', () => {
  it('conta dias seguidos e guarda o recorde', () => {
    const feitos = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-26', '2026-12-27']
    expect(sequencia(feitos, 7, HOJE)).toEqual({ atual: 2, recorde: 3, unidade: 'dias' })
  })
  it('a sequência não se perde antes de o dia acabar, mas perde-se depois', () => {
    expect(sequencia(['2026-12-25', '2026-12-26'], 7, HOJE).atual).toBe(2)
    expect(sequencia(['2026-12-24', '2026-12-25'], 7, HOJE).atual).toBe(0)
  })
  it('com meta abaixo de 7 conta semanas em que a meta foi atingida', () => {
    const feitos = ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16', '2026-12-22']
    expect(sequencia(feitos, 2, HOJE)).toEqual({ atual: 2, recorde: 2, unidade: 'semanas' })
  })
  it('a evitar: dias desde a última falha', () => {
    expect(semFalhar(['2026-12-20'], '2026-12-01', HOJE)).toEqual({ atual: 7, recorde: 19 })
    expect(semFalhar([], '2026-12-27', HOJE)).toEqual({ atual: 1, recorde: 1 })
    expect(semFalhar([HOJE], '2026-12-25', HOJE)).toEqual({ atual: 0, recorde: 2 })
  })
})
