import { diasDaSemana, diasEntre, segunda, somarDias } from '../base/datas'

/** Dia de folga ou de pausa: se não se cumprir, não conta nem parte. */
type Folga = (dia: string) => boolean
const nunca: Folga = () => false

/** Com meta 7 conta dias seguidos; abaixo disso, semanas seguidas em que a meta foi atingida. */
export function sequencia(feitos: string[], meta: number, hoje: string, folga: Folga = nunca): { atual: number; recorde: number; unidade: 'dias' | 'semanas' } {
  const passo = meta >= 7 ? 1 : 7
  let periodos = [...new Set(feitos)].filter((d) => d <= hoje)
  const marcados = new Set(periodos)
  const livre = (d: string) => folga(d) && !marcados.has(d)
  // Numa semana com dias livres pede-se proporcionalmente menos.
  const pedido = (s: string) => Math.round((meta * diasDaSemana(s).filter((d) => !livre(d)).length) / 7)
  if (passo === 7) {
    const n = new Map<string, number>()
    for (const d of periodos) n.set(segunda(d), (n.get(segunda(d)) ?? 0) + 1)
    periodos = [...n].filter(([s, q]) => q >= pedido(s)).map(([s]) => s)
  }
  const salta = passo === 1 ? livre : (s: string) => pedido(s) === 0
  /** Entre `a` e `b` não há nenhum dia (ou semana) que contasse. */
  const ligados = (a: string, b: string) => {
    for (let d = somarDias(a, passo); d < b; d = somarDias(d, passo)) if (!salta(d)) return false
    return true
  }
  let [recorde, corrida, anterior] = [0, 0, '']
  for (const p of periodos.sort()) {
    corrida = anterior && ligados(anterior, p) ? corrida + 1 : 1
    recorde = Math.max(recorde, corrida)
    anterior = p
  }
  // A sequência continua viva enquanto o dia (ou a semana) atual ainda puder ser cumprido.
  const agora = passo === 1 ? hoje : segunda(hoje)
  const viva = anterior !== '' && ligados(anterior, agora)
  return { atual: viva ? corrida : 0, recorde, unidade: passo === 1 ? 'dias' : 'semanas' }
}

const MEIA_VIDA = 13
const numeroDoDia = (d: string) => Date.parse(d) / 86_400_000

/**
 * Força de um hábito, de 0 a 1: uma média em que os dias recentes pesam mais. Cumprir aproxima-a de 1 e
 * falhar um dia tira pouco; ao fim de 13 dias seguidos sem cumprir fica em metade. Com meta abaixo de 7,
 * cada dia vale o que se cumpriu nos últimos 7. O dia de hoje só conta quando já está decidido.
 * Num hábito de `cada` em `cada` dias, cada vez pesa por esses dias todos.
 */
export function forca(dias: string[], meta: number, hoje: string, evitarDesde?: string, folga: Folga = nunca, cada = 1): number {
  const marcados = new Set(dias.filter((d) => d <= hoje).map(numeroDoDia))
  const fim = numeroDoDia(hoje) - (marcados.has(numeroDoDia(hoje)) ? 0 : 1)
  const inicio = evitarDesde ? numeroDoDia(evitarDesde) : Math.min(...marcados)
  const guarda = 0.5 ** (cada / MEIA_VIDA)
  const livre = (d: number) => !evitarDesde && !marcados.has(d) && folga(new Date(d * 86_400_000).toISOString().slice(0, 10))
  let f = 0
  for (let d = inicio; d <= fim; d++) {
    if (livre(d)) continue
    let v = Number(marcados.has(d))
    if (evitarDesde) v = 1 - v
    else if (meta < 7) {
      let n = 0
      let livres = 0
      for (let i = 0; i < 7; i++) {
        n += Number(marcados.has(d - i))
        livres += Number(livre(d - i))
      }
      const pedido = Math.round((meta * (7 - livres)) / 7)
      if (!pedido && !marcados.has(d)) continue
      v = Math.min(1, n / Math.max(1, pedido))
    }
    f = f * guarda + v * (1 - guarda)
  }
  return f
}

/**
 * Nos últimos 30 dias, quantos contavam e quantos se cumpriram: uma falha não volta a zero. Num hábito a
 * evitar, `marcas` são as falhas. O dia de hoje por fazer ainda não conta.
 */
export function ultimos30(marcas: string[], hoje: string, desde: string, folga: Folga = nunca, evitar = false): { feitos: number; total: number } {
  const m = new Set(marcas)
  const primeiro = evitar ? desde : [desde, ...marcas].sort()[0]!
  let [feitos, total] = [0, 0]
  for (let i = 0, d = hoje; i < 30 && d >= primeiro; d = somarDias(hoje, -++i)) {
    const ok = evitar ? !m.has(d) : m.has(d)
    if (!ok && !evitar && (i === 0 || folga(d))) continue
    feitos += Number(ok)
    total++
  }
  return { feitos, total }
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
