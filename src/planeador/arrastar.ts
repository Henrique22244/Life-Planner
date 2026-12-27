// Contas do arrasto na vista de semana, em horas decimais.
export const PASSO = 0.25
export const DURACAO_TOQUE = 1.5

export const horaTexto = (h: number) =>
  h >= 24 ? '23:59' : `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`

/** Intervalo escolhido: arrastar em qualquer sentido; um toque sem arrastar dá um bloco de 1h30. */
export function intervalo(a: number, b: number, ate = 24): [number, number] {
  if (a === b) {
    const de = Math.floor(a * 2) / 2
    return [de, Math.min(ate, de + DURACAO_TOQUE)]
  }
  return [Math.min(a, b), Math.max(a, b)]
}
