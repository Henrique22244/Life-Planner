import { diasEntre, segunda, somarDias } from '../base/datas'

/** Com meta 7 conta dias seguidos; abaixo disso, semanas seguidas em que a meta foi atingida. */
export function sequencia(feitos: string[], meta: number, hoje: string): { atual: number; recorde: number; unidade: 'dias' | 'semanas' } {
  const passo = meta >= 7 ? 1 : 7
  let periodos = [...new Set(feitos)].filter((d) => d <= hoje)
  if (passo === 7) {
    const n = new Map<string, number>()
    for (const d of periodos) n.set(segunda(d), (n.get(segunda(d)) ?? 0) + 1)
    periodos = [...n].filter(([, q]) => q >= meta).map(([s]) => s)
  }
  let [recorde, corrida, anterior] = [0, 0, '']
  for (const p of periodos.sort()) {
    corrida = anterior && somarDias(anterior, passo) === p ? corrida + 1 : 1
    recorde = Math.max(recorde, corrida)
    anterior = p
  }
  // A sequência continua viva enquanto o dia (ou a semana) atual ainda puder ser cumprido.
  const agora = passo === 1 ? hoje : segunda(hoje)
  const viva = anterior === agora || anterior === somarDias(agora, -passo)
  return { atual: viva ? corrida : 0, recorde, unidade: passo === 1 ? 'dias' : 'semanas' }
}

/** Hábito a evitar: dias sem falhar, contando o de hoje, e o melhor período. */
export function semFalhar(falhas: string[], desde: string, hoje: string): { atual: number; recorde: number } {
  let inicio = desde
  let recorde = 0
  for (const f of [...new Set(falhas)].filter((d) => d >= desde && d <= hoje).sort()) {
    recorde = Math.max(recorde, diasEntre(inicio, f))
    inicio = somarDias(f, 1)
  }
  const atual = Math.max(0, diasEntre(inicio, hoje) + 1)
  return { atual, recorde: Math.max(recorde, atual) }
}
