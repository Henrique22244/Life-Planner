import { expect, it } from 'vitest'
import type { Diario } from '../base/tipos'
import { avaliacoes, pontosVida } from './roda'

const d = (data: string, chave: string, numero: number): Diario => ({ id: data + chave, updatedAt: '', deletedAt: null, data, chave, numero, texto: '' })
it('cada área mostra a última avaliação e a do dia anterior em que foi avaliada', () => {
  const m = avaliacoes([d('2027-01-01', 'vida:corpo', 4), d('2027-02-01', 'vida:corpo', 7), d('2027-02-01', 'vida:mente', 6), d('2027-02-01', 'agua', 3)])
  expect([m.get('corpo'), m.get('mente'), m.get('casa')]).toEqual([{ agora: 7, antes: 4 }, { agora: 6, antes: null }, undefined])
  expect(pontosVida(m)).toBe(65)
})
