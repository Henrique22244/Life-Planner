import { describe, expect, it } from 'vitest'
import { somarDias } from '../base/datas'
import { dispensado, emPausa, foraDoDia, mudarPausa, proximaVez } from './folgas'
import { forca, semFalhar, sequencia, ultimos30 } from './sequencias'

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

describe('folgas e pausas', () => {
  const de = (...dias: string[]) => (d: string) => dias.includes(d)
  const seguidos = (n: number, ate: string) => Array.from({ length: n }, (_, i) => somarDias(ate, -i))
  it('um dia de folga não parte a sequência nem conta para ela', () => {
    const feitos = ['2026-12-23', '2026-12-24', '2026-12-26']
    expect(sequencia(feitos, 7, HOJE).atual).toBe(1)
    expect(sequencia(feitos, 7, HOJE, de('2026-12-25')).atual).toBe(3)
    expect(sequencia(['2026-12-24'], 7, HOJE, de('2026-12-25', '2026-12-26')).atual).toBe(1)
  })
  it('numa semana com folgas pede-se menos, e uma semana toda de folga é saltada', () => {
    const feitos = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-21', '2026-12-22', '2026-12-23']
    const semana = seguidos(7, '2026-12-20')
    expect(sequencia(feitos, 3, HOJE).atual).toBe(1)
    expect(sequencia(feitos, 3, HOJE, de(...semana)).atual).toBe(2)
  })
  it('a força não desce em dias de folga', () => {
    const feitos = seguidos(30, '2026-12-20')
    const ferias = seguidos(7, HOJE)
    expect(forca(feitos, 7, HOJE, undefined, de(...ferias))).toBe(forca(feitos, 7, '2026-12-20'))
    expect(forca(feitos, 7, HOJE)).toBeLessThan(forca(feitos, 7, '2026-12-20'))
  })
  it('«x de y dias» desconta folgas e o dia de hoje ainda por fazer, e não volta a zero', () => {
    const feitos = ['2026-12-20', '2026-12-21', '2026-12-23']
    expect(ultimos30(feitos, HOJE, '2026-12-20')).toEqual({ feitos: 3, total: 7 })
    expect(ultimos30(feitos, HOJE, '2026-12-20', de('2026-12-22'))).toEqual({ feitos: 3, total: 6 })
    expect(ultimos30(seguidos(100, HOJE), HOJE, '2026-01-01')).toEqual({ feitos: 30, total: 30 })
    expect(ultimos30(['2026-12-25'], HOJE, '2026-12-20', undefined, true)).toEqual({ feitos: 7, total: 8 })
  })
  it('a pausa começa hoje, acaba ontem, e ligada e desligada no mesmo dia não deixa rasto', () => {
    const p = mudarPausa(undefined, true, '2026-12-20')
    expect(mudarPausa(p, true, '2026-12-22')).toEqual(p)
    expect(mudarPausa(p, false, '2026-12-27')).toEqual([{ de: '2026-12-20', ate: '2026-12-26' }])
    expect(mudarPausa(p, false, '2026-12-20')).toEqual([])
    expect([emPausa({ pausas: p }, '2026-12-19'), emPausa({ pausas: p }, '2027-01-30')]).toEqual([false, true])
  })
})

describe('hábitos de x em x dias', () => {
  const barba = { cada: { dias: 3, de: '2026-12-15' } }
  const folga = (d: string) => dispensado(barba, d)
  it('calha no primeiro dia e depois de 3 em 3, também na mudança de ano', () => {
    const dias = Array.from({ length: 7 }, (_, i) => somarDias('2026-12-15', i))
    expect(dias.map((d) => !foraDoDia(barba, d))).toEqual([true, false, false, true, false, false, true])
    expect([foraDoDia(barba, '2026-12-14'), foraDoDia(barba, '2027-01-02'), foraDoDia({}, '2026-12-16')]).toEqual([true, false, false])
  })
  it('diz o próximo dia em que calha', () => {
    expect(['2026-12-10', '2026-12-15', '2026-12-16', '2026-12-17'].map((d) => proximaVez(barba.cada, d))).toEqual(['2026-12-15', '2026-12-18', '2026-12-18', '2026-12-18'])
  })
  it('os dias em que não calha não partem a sequência, mas falhar um dos certos parte', () => {
    expect(sequencia(['2026-12-15', '2026-12-18', '2026-12-21', '2026-12-24'], 7, '2026-12-26', folga).atual).toBe(4)
    expect(sequencia(['2026-12-15', '2026-12-18', '2026-12-24'], 7, '2026-12-26', folga)).toEqual({ atual: 1, recorde: 2, unidade: 'dias' })
    expect(ultimos30(['2026-12-15', '2026-12-18', '2026-12-24'], '2026-12-26', '2026-12-15', folga)).toEqual({ feitos: 3, total: 4 })
  })
  it('a força cresce ao ritmo do calendário e não ao número de vezes', () => {
    const feitos = Array.from({ length: 13 }, (_, i) => somarDias('2026-12-15', 3 * i))
    const fim = feitos.at(-1)!
    expect(forca(feitos, 7, fim, undefined, folga, 3)).toBeCloseTo(1 - 0.5 ** 3)
  })
})
