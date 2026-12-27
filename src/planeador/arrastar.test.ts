import { describe, expect, it } from 'vitest'
import { deslocar, horaTexto, intervalo } from './arrastar'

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
  it('mover um bloco mantém a duração e os minutos', () => {
    expect(deslocar('09:00', '10:30', 2.25)).toEqual({ inicio: '11:15', fim: '12:45' })
    expect(deslocar('09:10', '09:40', -0.25)).toEqual({ inicio: '08:55', fim: '09:25' })
  })
  it('mover não sai do dia mostrado', () => {
    expect(deslocar('07:00', '08:00', -5)).toEqual({ inicio: '06:00', fim: '07:00' })
    expect(deslocar('21:00', '22:00', 9)).toEqual({ inicio: '23:00', fim: '23:59' })
    expect(deslocar('22:00', '23:59', 1)).toEqual({ inicio: '22:00', fim: '23:59' })
    expect(deslocar('05:00', '06:00', 0)).toEqual({ inicio: '05:00', fim: '06:00' })
  })
})
