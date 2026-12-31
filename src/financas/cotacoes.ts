import { useSyncExternalStore } from 'react'
import { hoje } from '../base/datas'
import { definicao, definir, vivos } from '../base/db'
import { emCurso } from '../base/nuvem'
import type { Ativo } from '../base/tipos'

/*
 * Preços pela internet: TradingView para ações e ETF da Xetra, Coinbase para criptomoedas em euros e,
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
/** A chave da fonte antiga, que já não é precisa. */
const CHAVE_ANTIGA = 'financas.chaveCotacoes'
const INTERVALO_MS = 15 * 60_000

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

type Preco = Pick<Cotacao, 'preco' | 'dia'>
async function pedir(url: string, corpo?: string): Promise<Response> {
  return fetch(url, { ...(corpo && { method: 'POST', body: corpo }), cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20_000) })
    .catch(() => { throw new Error('Sem ligação às cotações. Ficam os últimos preços.') })
}
const FALHOU = 'A fonte das cotações não respondeu bem. Ficam os últimos preços.'
const lerJson = (r: Response) => r.json().catch(() => { throw new Error(FALHOU) })
const valido = (preco: number, dia: string): Preco | null => (Number.isFinite(preco) && preco > 0 ? { preco, dia } : null)

/** Devolve null se a fonte não conhece o ticker. */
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
/** Todas de uma vez: a cotação da Xetra com 15 minutos de atraso ou, com a bolsa fechada, o fecho. Falta quem a fonte não conhece. */
async function pedirBolsa(tickers: string[]): Promise<Record<string, Preco | null>> {
  const r = await pedir('https://scanner.tradingview.com/global/scan', JSON.stringify({
    symbols: { tickers: tickers.map((t) => `XETR:${t.replace(/\.DE$/, '')}`) }, columns: ['close', 'currency', 'time'],
  }))
  if (!r.ok) throw new Error(FALHOU)
  const linhas: { s: string; d: [number, string, number] }[] | undefined = (await lerJson(r))?.data
  if (!Array.isArray(linhas)) throw new Error(FALHOU)
  return Object.fromEntries(linhas.filter(({ d }) => d[1] === 'EUR')
    .map(({ s, d }) => [`${s.replace('XETR:', '')}.DE`, valido(d[0], new Date(d[2] * 1000).toISOString().slice(0, 10))]))
}

async function gravar(t: string, novo: Preco | null) {
  const agora = new Date().toISOString()
  const todas = await definicao<Cotacoes>(COTACOES, {})
  const velha = todas[t] ?? { preco: 0, dia: '', em: '' }
  // O mesmo preço outra vez não é notícia: não passa por cima de um escrito à mão entretanto.
  const mudou = novo && (novo.preco !== velha.preco || novo.dia !== velha.dia)
  await definir(COTACOES, { ...todas, [t]: { ...velha, ...(mudou && { ...novo, em: agora }), tentado: agora } } satisfies Cotacoes)
}

/** Pede os preços em falta, ou todos se for `ja`. O que falhar mantém o preço anterior. */
async function buscar(ja: boolean) {
  if (await definicao(CHAVE_ANTIGA, '')) await definir(CHAVE_ANTIGA, '')
  const antes = await definicao<Cotacoes>(COTACOES, {})
  const tickers = [...new Set((await vivos('ativos')).map((a) => normal(a.ticker)))]
    .filter((t) => fonteDe(t) && (ja || !antes[t] || Date.now() - Date.parse(antes[t].tentado) >= INTERVALO_MS))
  let erro = ''
  // A falha de uma fonte não impede as outras.
  const tentar = (f: () => Promise<void>) => f().catch((e: Error) => { erro = e.message })
  const bolsa = tickers.filter((t) => fonteDe(t) === 'bolsa')
  if (bolsa.length) await tentar(async () => {
    const precos = await pedirBolsa(bolsa)
    for (const t of bolsa) await gravar(t, precos[t] ?? null)
  })
  for (const t of tickers) if (fonteDe(t) !== 'bolsa') await tentar(async () => gravar(t, await (fonteDe(t) === 'fundo' ? pedirFundo(t) : pedirCripto(t))))
  return erro
}

interface Estado { ocupado: boolean; erro: string }
let estado: Estado = { ocupado: false, erro: '' }
const ouvintes = new Set<() => void>()
const mudar = (e: Estado) => { estado = e; ouvintes.forEach((f) => f()) }
export const useEstadoCotacoes = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => estado)

let fila: Promise<unknown> = Promise.resolve()
/** Nunca falha para fora: devolve a mensagem de erro, ou vazio. Um pedido feito a meio de outro corre a seguir. */
export function atualizarCotacoes(ja = false): Promise<string> {
  const vez = fila.then(async () => {
    mudar({ ocupado: true, erro: '' })
    const erro = await buscar(ja).catch((e: Error) => e.message)
    mudar({ ocupado: false, erro })
    return erro
  })
  fila = vez
  return vez
}

/** Atualiza ao abrir a app, ao voltar a ela, quando regressa a internet e, com ela aberta, de 15 em 15 minutos. */
export function manterCotacoes(): () => void {
  let espera = 0
  const ja = () => {
    clearTimeout(espera)
    // Primeiro a sincronização: se o outro aparelho já pediu os preços há pouco, não se repetem.
    espera = window.setTimeout(async () => {
      await emCurso()
      if (navigator.onLine && !document.hidden && !estado.ocupado) void atualizarCotacoes()
    }, 1000)
  }
  ja()
  const relogio = window.setInterval(ja, INTERVALO_MS)
  document.addEventListener('visibilitychange', ja)
  window.addEventListener('focus', ja)
  window.addEventListener('online', ja)
  return () => {
    clearTimeout(espera)
    clearInterval(relogio)
    document.removeEventListener('visibilitychange', ja)
    window.removeEventListener('focus', ja)
    window.removeEventListener('online', ja)
  }
}
