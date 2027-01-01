import { expect, it } from 'vitest'
import type { Diario } from '../base/tipos'
import { focoDaSemana, focoPorDia } from './horasFoco'

const d = (data: string, chave: string, numero: number) => ({ data, chave, numero, texto: '', id: data + chave, updatedAt: '', deletedAt: null }) as Diario

it('a semana soma os dias preenchidos', () => {
  const dias = focoPorDia([d('2026-12-28', 'foco', 6.5), d('2027-01-03', 'foco', 2), d('2027-01-04', 'foco', 9), d('2026-12-29', 'sono', 8)])
  expect(focoDaSemana('2026-12-28', dias, 40)).toBe(8.5)
  expect(focoDaSemana('2027-01-04', dias, null)).toBe(9)
})

it('sem dias preenchidos vale o total antigo', () => {
  expect(focoDaSemana('2026-12-21', new Map(), 40)).toBe(40)
  expect(focoDaSemana('2026-12-21', new Map(), undefined)).toBeNull()
  expect(focoDaSemana('2026-12-21', new Map([['2026-12-22', 0]]), 40)).toBe(0)
})
