import { describe, expect, it } from 'vitest'
import type { Viagem } from '../base/tipos'
import { inverter, projetar } from './projecao'
import { diasDaViagem, foiVisitada, lerPlano, paisesVisitados } from './regras'

const v = (x: Partial<Viagem>): Viagem => ({ id: 'v', updatedAt: '', deletedAt: null, nome: '', inicio: '', fim: '', visitada: false, cidades: [], alojamento: '', transporte: '', orcamento: 0, notas: '', ...x })
const roma = { nome: 'Roma', pais: 'IT', lat: 41.9, lng: 12.5 }

describe('viagens', () => {
  it('passa a visitada depois da data de fim, e só essa pinta o mapa', () => {
    const feita = v({ inicio: '2027-01-01', fim: '2027-01-03', cidades: [roma] })
    expect(foiVisitada(feita, '2027-01-03')).toBe(false)
    expect(foiVisitada(feita, '2027-01-04')).toBe(true)
    const futura = v({ inicio: '2027-08-01', fim: '2027-08-03', cidades: [{ ...roma, pais: 'FR' }] })
    expect([...paisesVisitados([feita, futura], '2027-01-04')]).toEqual(['IT'])
  })
  it('sem data de fim conta o dia de início, e sem datas só se for marcada', () => {
    expect(foiVisitada(v({ inicio: '2027-01-02' }), '2027-01-02')).toBe(false)
    expect(foiVisitada(v({ inicio: '2027-01-02' }), '2027-01-03')).toBe(true)
    expect(foiVisitada(v({}), '2027-01-03')).toBe(false)
    expect(foiVisitada(v({ visitada: true }), '2027-01-03')).toBe(true)
  })
  it('conta os dias, mesmo sem data de fim', () => {
    expect(diasDaViagem(v({ inicio: '2027-02-27', fim: '2027-03-01' }))).toEqual(['2027-02-27', '2027-02-28', '2027-03-01'])
    expect(diasDaViagem(v({ inicio: '2027-02-27' }))).toHaveLength(1)
  })
  it('lê o plano linha a linha', () => {
    expect(lerPlano('9:30 Santuário\n- 13h Almoço\n\n21:00 - Procissão\n2 bilhetes de comboio')).toEqual([
      { hora: '09:30', texto: 'Santuário' }, { hora: '13:00', texto: 'Almoço' }, { hora: '21:00', texto: 'Procissão' }, { hora: '', texto: '2 bilhetes de comboio' },
    ])
  })
  it('um toque no mapa devolve as coordenadas certas', () => {
    const [x, y] = projetar(roma.lat, roma.lng)
    const c = inverter(x, y)
    expect(c.lat).toBeCloseTo(roma.lat, 6)
    expect(c.lng).toBeCloseTo(roma.lng, 6)
  })
})
