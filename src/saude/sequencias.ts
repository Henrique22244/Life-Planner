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

const MEIA_VIDA = 13
const numeroDoDia = (d: string) => Date.parse(d) / 86_400_000

/**
 * Força de um hábito, de 0 a 1: uma média em que os dias recentes pesam mais. Cumprir aproxima-a de 1 e
 * falhar um dia tira pouco; ao fim de 13 dias seguidos sem cumprir fica em metade. Com meta abaixo de 7,
 * cada dia vale o que se cumpriu nos últimos 7. O dia de hoje só conta quando já está decidido.
 */
export function forca(dias: string[], meta: number, hoje: string, evitarDesde?: string): number {
  const marcados = new Set(dias.filter((d) => d <= hoje).map(numeroDoDia))
  const fim = numeroDoDia(hoje) - (marcados.has(numeroDoDia(hoje)) ? 0 : 1)
  const inicio = evitarDesde ? numeroDoDia(evitarDesde) : Math.min(...marcados)
  const guarda = 0.5 ** (1 / MEIA_VIDA)
  let f = 0
  for (let d = inicio; d <= fim; d++) {
    let v = Number(marcados.has(d))
    if (evitarDesde) v = 1 - v
    else if (meta < 7) {
      let n = 0
      for (let i = 0; i < 7; i++) n += Number(marcados.has(d - i))
      v = Math.min(1, n / meta)
    }
    f = f * guarda + v * (1 - guarda)
  }
  return f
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
