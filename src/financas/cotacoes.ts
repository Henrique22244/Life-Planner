import { useSyncExternalStore } from 'react'
import { hoje } from '../base/datas'
import { definicao, definir, vivos } from '../base/db'
import { emCurso } from '../base/nuvem'
import type { Ativo } from '../base/tipos'

/*
 * Preços pela internet: Alpha Vantage para ações e ETF da Xetra, Coinbase para criptomoedas em euros e,
 * para o PPR, o fundos.json que a publicação deixa ao lado da app (scripts/cotacao-ppr.mjs).
 * Ficam num registo à parte e não em cada ativo: na sincronização ganha o registo mais recente, e um
 * aparelho desatualizado, ao gravar um preço, desfazia o que se tivesse editado ou apagado no outro.
 */
export interface Cotacao {
  /** 0 enquanto nunca houve preço. */
  preco: number
  /** Dia de bolsa a que o preço diz respeito. */
  dia: string
  /** Quando se recebeu este preço pela primeira vez e quando se pediu pela última vez. */
  em: string
  tentado: string
}
export type Cotacoes = Record<string, Cotacao>

export const COTACOES = 'financas.cotacoes'
export const CHAVE_COTACOES = 'financas.chaveCotacoes'
const INTERVALO_MS = 15 * 60_000
/** O plano gratuito da Alpha Vantage aceita um pedido por segundo e 25 por dia. */
const PAUSA_MS = 1300

export const normal = (ticker: string) => ticker.trim().toUpperCase()
/** Só o que se sabe que vem em euros; o resto fica com o preço escrito à mão. */
export function fonteDe(ticker: string): 'bolsa' | 'cripto' | 'fundo' | null {
  const t = normal(ticker)
  if (t === 'CI-PRIME') return 'fundo'
  return /^[A-Z0-9]+\.DE$/.test(t) ? 'bolsa' : /^[A-Z0-9]+-EUR$/.test(t) ? 'cripto' : null
}

/** Põe em cada ativo o preço recebido, se for mais recente do que o que lá está. */
export const comCotacoes = (ativos: Ativo[], cotacoes: Cotacoes): Ativo[] => ativos.map((a) => {
  const c = cotacoes[normal(a.ticker)]
  return c && c.preco > 0 && Date.parse(c.em) > (Date.parse(a.precoEm) || 0) ? { ...a, preco: c.preco, precoEm: c.dia } : a
})

/** As ações pedem-se uma vez por dia, porque a fonte só dá o valor de fecho. */
function porPedir(ticker: string, c: Cotacao | undefined): boolean {
  if (!c) return true
  return fonteDe(ticker) === 'bolsa' ? new Date(c.tentado).toDateString() !== new Date().toDateString() : Date.now() - Date.parse(c.tentado) >= INTERVALO_MS
}

type Preco = Pick<Cotacao, 'preco' | 'dia'>
async function pedir(url: string): Promise<Response> {
  return fetch(url, { cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20_000) })
    .catch(() => { throw new Error('Sem ligação às cotações. Ficam os últimos preços.') })
}
const FALHOU = 'A fonte das cotações não respondeu bem. Ficam os últimos preços.'
const lerJson = (r: Response) => r.json().catch(() => { throw new Error(FALHOU) })
const valido = (preco: number, dia: string): Preco | null => (Number.isFinite(preco) && preco > 0 ? { preco, dia } : null)

/** Devolve null se a fonte não conhece o ticker. Falha se não vale a pena continuar a pedir. */
async function pedirCripto(ticker: string): Promise<Preco | null> {
  const r = await pedir(`https://api.coinbase.com/v2/prices/${ticker}/spot`)
  if (r.status === 404 || r.status === 400) return null
  if (!r.ok) throw new Error(FALHOU)
  return valido(Number((await lerJson(r))?.data?.amount), hoje())
}
async function pedirFundo(ticker: string): Promise<Preco | null> {
  const r = await pedir('./fundos.json')
  if (!r.ok) throw new Error(FALHOU)
  const c = (await lerJson(r))?.[ticker]
  return c ? valido(Number(c.preco), String(c.dia)) : null
}
async function pedirBolsa(ticker: string, chave: string): Promise<Preco | null> {
  const q = new URLSearchParams({ function: 'TIME_SERIES_DAILY', symbol: ticker.replace(/\.DE$/, '.DEX'), apikey: chave })
  const r = await pedir(`https://www.alphavantage.co/query?${q}`)
  if (!r.ok) throw new Error(FALHOU)
  // Os erros também chegam com o estado 200.
  const j = await lerJson(r)
  if (j?.Information || j?.Note) throw new Error('A Alpha Vantage não aceitou mais pedidos: o plano gratuito dá 25 por dia. Os preços em falta ficam para a próxima.')
  if (/apikey/i.test(j?.['Error Message'] ?? '')) throw new Error('A Alpha Vantage não aceitou a chave.')
  if (j?.['Error Message']) return null
  const dias = j?.['Time Series (Daily)']
  if (!dias) throw new Error(FALHOU)
  const dia = Object.keys(dias).sort().at(-1) ?? ''
  return valido(Number(dias[dia]?.['4. close']), dia)
}

/** Pede os preços em falta, um a um. Cada um fica logo gravado; o que falhar mantém o preço anterior. */
async function buscar(pausa: number) {
  const chave = await definicao(CHAVE_COTACOES, '')
  const antes = await definicao<Cotacoes>(COTACOES, {})
  const tickers = [...new Set((await vivos('ativos')).map((a) => normal(a.ticker)))]
    .filter((t) => fonteDe(t) && (chave || fonteDe(t) !== 'bolsa') && porPedir(t, antes[t]))
    // Se o limite não chegar para todos, os mais atrasados vão primeiro.
    .sort((a, b) => (antes[a]?.tentado ?? '').localeCompare(antes[b]?.tentado ?? '') || a.localeCompare(b))
  let erro = ''
  let parada = false
  let primeiro = true
  for (const t of tickers) {
    const bolsa = fonteDe(t) === 'bolsa'
    if (bolsa && parada) continue
    try {
      if (bolsa && !primeiro) await new Promise((f) => setTimeout(f, pausa))
      if (bolsa) primeiro = false
      const novo = await (bolsa ? pedirBolsa(t, chave) : fonteDe(t) === 'fundo' ? pedirFundo(t) : pedirCripto(t))
      const agora = new Date().toISOString()
      const todas = await definicao<Cotacoes>(COTACOES, {})
      const velha = todas[t] ?? { preco: 0, dia: '', em: '' }
      // O mesmo preço outra vez não é notícia: não passa por cima de um escrito à mão entretanto.
      const mudou = novo && (novo.preco !== velha.preco || novo.dia !== velha.dia)
      await definir(COTACOES, { ...todas, [t]: { ...velha, ...(mudou && { ...novo, em: agora }), tentado: agora } } satisfies Cotacoes)
    } catch (e) {
      erro = (e as Error).message
      // A falha de uma fonte não impede a outra.
      if (bolsa) parada = true
    }
  }
  return erro
}

interface Estado { ocupado: boolean; erro: string }
let estado: Estado = { ocupado: false, erro: '' }
const ouvintes = new Set<() => void>()
const mudar = (e: Estado) => { estado = e; ouvintes.forEach((f) => f()) }
export const useEstadoCotacoes = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => estado)

let fila: Promise<unknown> = Promise.resolve()
/** Nunca falha para fora: devolve a mensagem de erro, ou vazio. Um pedido feito a meio de outro corre a seguir. */
export function atualizarCotacoes(pausa = PAUSA_MS): Promise<string> {
  const vez = fila.then(async () => {
    mudar({ ocupado: true, erro: '' })
    const erro = await buscar(pausa).catch((e: Error) => e.message)
    mudar({ ocupado: false, erro })
    return erro
  })
  fila = vez
  return vez
}

/** Atualiza ao abrir a app, ao voltar a ela e quando regressa a internet. */
export function manterCotacoes(): () => void {
  let espera = 0
  const ja = () => {
    clearTimeout(espera)
    // Primeiro a sincronização: se o outro aparelho já pediu os preços de hoje, não se gastam mais pedidos.
    espera = window.setTimeout(async () => {
      await emCurso()
      if (navigator.onLine && !document.hidden && !estado.ocupado) void atualizarCotacoes()
    }, 1000)
  }
  ja()
  document.addEventListener('visibilitychange', ja)
  window.addEventListener('focus', ja)
  window.addEventListener('online', ja)
  return () => {
    clearTimeout(espera)
    document.removeEventListener('visibilitychange', ja)
    window.removeEventListener('focus', ja)
    window.removeEventListener('online', ja)
  }
}
