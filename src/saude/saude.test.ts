import { describe, expect, it } from 'vitest'
import type { Serie, Treino } from '../base/tipos'
import { diasAteRecuperar, fadiga, itemDoPlano, recordes, segundos, seriesPorMusculo, ultimaVez, volume } from './calculo'
import { biblioteca, INCLUIDOS, MUSCULOS, procurar } from './biblioteca'

const s = (kg: number, reps: number, extra: Partial<Serie> = {}): Serie => ({ tipo: 'Normal', kg, reps, feita: true, ...extra })
const treino = (id: string, inicio: string, fim: string, exercicioId: string, series: Serie[]): Treino =>
  ({ id, updatedAt: '', deletedAt: null, nome: '', planoId: '', inicio, fim, notas: '', itens: [{ exercicioId, descanso: 90, series }] })

const SUPINO = 'supino-plano-com-barra'
const t1 = treino('1', '2027-01-04T18:00:00Z', '2027-01-04T19:00:00Z', SUPINO, [s(20, 10, { tipo: 'Aquecimento' }), s(60, 10), s(60, 8), s(80, 1, { feita: false })])
const t2 = treino('2', '2027-01-06T18:00:00Z', '2027-01-06T19:00:00Z', SUPINO, [s(65, 6)])
const bib = biblioteca([])

describe('biblioteca', () => {
  it('não tem exercícios repetidos nem músculos desconhecidos', () => {
    expect(new Set(INCLUIDOS.map((e) => e.id)).size).toBe(INCLUIDOS.length)
    for (const e of INCLUIDOS) for (const m of [e.musculo, ...e.secundarios]) expect(MUSCULOS, e.nome).toContain(m)
  })
  it('encontra sem acentos', () => {
    expect(procurar(bib.values(), 'triceps corda', '').map((e) => e.nome)).toEqual(['Extensão de tríceps com corda'])
  })
})
describe('treino', () => {
  it('o volume ignora aquecimento e séries por fazer', () => expect(volume(t1)).toBe(1080))
  it('o tempo vem da hora de início, mesmo depois de fechar a app', () => {
    expect(segundos({ ...t1, fim: '' }, Date.parse('2027-01-04T18:10:00Z'))).toBe(600)
  })
  it('mostra a última vez e preenche o plano com essas cargas', () => {
    expect(ultimaVez([t1, t2], SUPINO)[0]!.kg).toBe(65)
    const item = itemDoPlano({ exercicioId: SUPINO, series: 3, reps: 8, kg: 40, descanso: 120 }, [t1])
    expect(item.series.map((x) => [x.kg, x.reps, x.feita])).toEqual([[60, 8, false], [60, 8, false], [60, 8, false]])
  })
  it('só há recorde quando se bate uma carga anterior', () => {
    expect(recordes([t1, t2], t2)).toEqual([{ exercicioId: SUPINO, kg: 65 }])
    expect(recordes([t1, t2], t1)).toEqual([])
  })
  it('conta séries por músculo, com secundários a metade, e a fadiga passa em 4 dias', () => {
    expect(Object.fromEntries(seriesPorMusculo([t1], bib, '2027-01-01'))).toEqual({ Peito: 2, Tríceps: 1, Ombros: 1 })
    expect(fadiga([t1], bib, Date.parse(t1.fim)).get('Peito')).toBeCloseTo(2 / 12)
    expect(fadiga([t1], bib, Date.parse('2027-01-08T19:00:00Z')).size).toBe(0)
  })
})

describe('recuperação', () => {
  it('diz quantos dias faltam a cada músculo, contando do último treino', () => {
    expect(diasAteRecuperar([t1, t2], bib, Date.parse('2027-01-07T19:00:00Z')).get('Peito')).toBe(3)
    expect(diasAteRecuperar([t1, t2], bib, Date.parse('2027-01-11T19:00:00Z')).size).toBe(0)
  })
})
