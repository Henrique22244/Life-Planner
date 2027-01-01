import { describe, expect, it } from 'vitest'
import type { Serie, Treino } from '../base/tipos'
import { acertarTempo, anterior, diasAteRecuperar, fadiga, itemDoPlano, itensDoTreino, recordes, repetirItem, segundos, seriesPorMusculo, ultimaVez, volume } from './calculo'
import { DIAS_RECUPERACAO } from './recuperacao'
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
    expect(item.series.map((x) => [x.kg, x.reps, x.feita])).toEqual([[60, 10, false], [60, 8, false], [60, 8, false]])
    expect(itemDoPlano({ exercicioId: SUPINO, series: 2, reps: 8, kg: 40, descanso: 120 }, []).series.map((x) => [x.kg, x.reps])).toEqual([[40, 8], [40, 8]])
  })
  it('repetir traz cada série com a carga e as repetições da última vez, mesmo num treino mais antigo', () => {
    const recente = treino('3', '2027-01-08T18:00:00Z', '2027-01-08T19:00:00Z', SUPINO, [s(20, 11), s(25, 10), s(30, 5)])
    const [velho] = t1.itens
    expect(repetirItem(recente.itens[0]!, [t1, recente]).series.map((x) => [x.kg, x.reps, x.feita])).toEqual([[20, 11, false], [25, 10, false], [30, 5, false]])
    // O aquecimento mantém-se, e as séries a valer não recebem a carga dele.
    expect(repetirItem({ ...velho!, series: velho!.series.slice(0, 3) }, [t1, recente]).series.map((x) => [x.tipo, x.kg, x.reps])).toEqual([['Aquecimento', 20, 10], ['Normal', 20, 11], ['Normal', 25, 10]])
  })
  it('a coluna Anterior não confunde o aquecimento com as séries a valer', () => {
    expect(anterior(ultimaVez([t1], SUPINO), [s(0, 0), s(0, 0), s(0, 0)], 0)).toMatchObject({ kg: 60, reps: 10 })
    expect(anterior(ultimaVez([t1], SUPINO), [s(0, 0), s(0, 0), s(0, 0)], 2)).toBeUndefined()
  })
  it('um treino feito passa a plano, sem contar o aquecimento', () => {
    expect(itensDoTreino(t1)).toEqual([{ exercicioId: SUPINO, series: 2, reps: 10, kg: 60, descanso: 90 }])
  })
  it('acerta o início e a duração de um treino', () => {
    const local = { ...t1, inicio: new Date(2027, 0, 4, 18, 0, 30).toISOString(), fim: new Date(2027, 0, 5, 14, 0, 30).toISOString() }
    const agora = new Date(2027, 0, 6).getTime()
    expect(acertarTempo(local, '2027-01-05', '13:00', 60, agora)).toEqual({ inicio: new Date(2027, 0, 5, 13, 0).toISOString(), fim: new Date(2027, 0, 5, 14, 0).toISOString() })
    // Sem mexer em nada, os segundos ficam como estavam.
    expect(acertarTempo(local, '2027-01-04', '18:00', 1200, agora)).toEqual({ inicio: local.inicio, fim: local.fim })
    expect(() => acertarTempo(local, '2027-01-07', '13:00', 60, agora)).toThrow('futuro')
    expect(() => acertarTempo(local, '2027-01-04', '18:00', 0, agora)).toThrow('duração')
  })
  it('só há recorde quando se bate uma carga anterior', () => {
    expect(recordes([t1, t2], t2)).toEqual([{ exercicioId: SUPINO, kg: 65 }])
    expect(recordes([t1, t2], t1)).toEqual([])
  })
  it('conta séries por músculo, com secundários a metade, e a fadiga passa com o tempo de cada músculo', () => {
    expect(Object.fromEntries(seriesPorMusculo([t1], bib, '2027-01-01'))).toEqual({ Peito: 2, Tríceps: 1, Ombros: 1 })
    expect(fadiga([t1], bib, Date.parse(t1.fim)).get('Peito')).toBeCloseTo(2 / 12)
    // Ao fim de 3 dias, o tríceps e os ombros já recuperaram e o peito ainda não.
    expect([...fadiga([t1], bib, Date.parse('2027-01-07T19:00:00Z')).keys()]).toEqual(['Peito'])
    expect(fadiga([t1], bib, Date.parse('2027-01-08T19:00:00Z')).size).toBe(0)
  })
})

describe('recuperação', () => {
  it('diz quantos dias faltam a cada músculo, contando do último treino', () => {
    expect(diasAteRecuperar([t1, t2], bib, Date.parse('2027-01-07T19:00:00Z')).get('Peito')).toBe(3)
    expect(diasAteRecuperar([t1, t2], bib, Date.parse('2027-01-11T19:00:00Z')).size).toBe(0)
  })
  it('cada músculo tem o seu tempo', () => {
    const m = diasAteRecuperar([t1], bib, Date.parse('2027-01-05T19:00:00Z'))
    expect(Object.fromEntries(m)).toEqual({ Peito: 3, Tríceps: 2, Ombros: 2 })
    expect(DIAS_RECUPERACAO.Gémeos).toBeLessThan(DIAS_RECUPERACAO.Quadríceps)
    expect(DIAS_RECUPERACAO.Quadríceps).toBeLessThan(DIAS_RECUPERACAO.Posteriores)
  })
})
