import { describe, expect, it } from 'vitest'
import { somarDias } from '../base/datas'
import { forca, semFalhar, sequencia } from './sequencias'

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

describe('força do hábito', () => {
  const seguidos = (n: number, ate = HOJE) => Array.from({ length: n }, (_, i) => somarDias(ate, -i))
  it('começa em zero, sobe a cumprir e nunca passa de 1', () => {
    expect(forca([], 7, HOJE)).toBe(0)
    expect(forca(seguidos(13), 7, HOJE)).toBeCloseTo(0.5)
    expect(forca(seguidos(400), 7, HOJE)).toBeGreaterThan(0.99)
    expect(forca(seguidos(400), 7, HOJE)).toBeLessThanOrEqual(1)
  })
  it('falhar um dia tira pouco; 13 dias seguidos tiram metade', () => {
    const cheio = seguidos(400, '2026-12-25')
    expect(forca([...cheio, HOJE], 7, HOJE)).toBeGreaterThan(0.94)
    expect(forca(seguidos(400, somarDias(HOJE, -14)), 7, HOJE)).toBeCloseTo(0.5)
  })
  it('hoje por fazer não desconta', () => {
    const ontem = seguidos(20, '2026-12-26')
    expect(forca(ontem, 7, HOJE)).toBe(forca(ontem, 7, '2026-12-26'))
  })
  it('3 vezes por semana, cumpridas, também chegam perto do máximo', () => {
    const dias = seguidos(400).filter((d) => [1, 3, 5].includes(new Date(d).getUTCDay()))
    expect(forca(dias, 3, HOJE)).toBeGreaterThan(0.99)
  })
  it('a evitar: sobe sem falhas e desce com elas, mesmo hoje', () => {
    const desde = somarDias(HOJE, -13)
    expect(forca([], 7, HOJE, desde)).toBeCloseTo(0.5)
    expect(forca([HOJE], 7, HOJE, desde)).toBeLessThan(0.5)
  })
})
