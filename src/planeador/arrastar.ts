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

/** Muda um bloco de hora (`delta` em horas) sem mexer na duração nem sair do dia. «23:59» conta como meia-noite. */
export function deslocar(inicio: string, fim: string, delta: number, de = 6) {
  const minutos = (t: string) => (t === '23:59' ? 1440 : Number(t.slice(0, 2)) * 60 + Number(t.slice(3)))
  const a = minutos(inicio)
  const dura = minutos(fim) - a
  const novo = Math.max(Math.min(de * 60, a), Math.min(1440 - dura, a + Math.round(delta * 60)))
  return { inicio: horaTexto(novo / 60), fim: horaTexto((novo + dura) / 60) }
}
