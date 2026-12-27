import { expect, it } from 'vitest'
import type { Diario, Habito } from '../base/tipos'
import { conselhoSono } from './conselho'

const reg = { updatedAt: '', deletedAt: null }
const h: Habito = { ...reg, id: 'a', nome: 'a', metaSemana: 7, ordem: 0 }
const d = (data: string, chave: string, numero: number): Diario => ({ ...reg, id: data + chave, data, chave, numero, texto: '' })
const p2 = (n: number) => String(n).padStart(2, '0')
const dias = (n: number) => Array.from({ length: n }, (_, i) => `2027-01-${p2(i + 1)}`)

it('compara os hábitos feitos nos dias bem e mal dormidos', () => {
  const diario = dias(20).flatMap((x, i) => [d(x, 'sono', i < 10 ? 8 : 5), d(x, 'habito:a', i < 10 ? 1 : i % 2)])
  expect(conselhoSono(diario, [h], 7)).toEqual({ com: 100, sem: 50 })
})
it('não diz nada com menos de 5 dias de cada lado', () => {
  expect(conselhoSono(dias(8).flatMap((x, i) => [d(x, 'sono', i < 4 ? 8 : 5), d(x, 'habito:a', 1)]), [h], 7)).toBeNull()
})
