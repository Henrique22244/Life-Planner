import { describe, expect, it } from 'vitest'
import { horaTexto, intervalo } from './arrastar'

describe('arrasto na semana', () => {
  it('arrastar para baixo ou para cima dá o mesmo intervalo', () => {
    expect(intervalo(9, 11.25)).toEqual([9, 11.25])
    expect(intervalo(11.25, 9)).toEqual([9, 11.25])
  })
  it('um toque sem arrastar dá 1h30 a partir da meia hora', () => {
    expect(intervalo(9.75, 9.75)).toEqual([9.5, 11])
    expect(intervalo(23.5, 23.5)).toEqual([23.5, 24])
  })
  it('escreve as horas com minutos e não passa das 23:59', () => {
    expect(horaTexto(9.25)).toBe('09:15')
    expect(horaTexto(24)).toBe('23:59')
  })
})
