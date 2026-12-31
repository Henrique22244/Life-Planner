import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alterar, criar, db, definicao, definir, NOMES_TABELAS, vivos } from '../base/db'
import type { Ativo } from '../base/tipos'
import { atualizarCotacoes, comCotacoes, COTACOES, fonteDe, type Cotacoes } from './cotacoes'

const ativo = (ticker: string, preco = 10, precoEm = '2026-01-01T10:00') => criar('ativos', { carteiraId: 'c', nome: ticker, ticker, preco, precoEm })
const precos = async () => Object.fromEntries(comCotacoes(await vivos('ativos'), await definicao<Cotacoes>(COTACOES, {})).map((a) => [a.ticker, a.preco]))
/** Resposta da TradingView: [preço, moeda, abertura do dia de bolsa]. */
const bolsa = (precos: Record<string, number>, dia = '2026-12-30', moeda = 'EUR') =>
  ({ data: Object.entries(precos).map(([t, p]) => ({ s: `XETR:${t}`, d: [p, moeda, Date.parse(`${dia}T08:00Z`) / 1000] })) })
/** Responde a cada endereço conforme a parte que se reconhece; um Error simula a falta de rede. */
const rede = (respostas: Record<string, unknown>) => {
  const f = vi.fn(async (url: string, _pedido?: RequestInit) => {
    const r = Object.entries(respostas).find(([t]) => url.includes(t))?.[1]
    if (r instanceof Error) throw r
    return new Response(JSON.stringify(r ?? {}), { status: r ? 200 : 404 })
  })
  vi.stubGlobal('fetch', f)
  return f
}
const passar = (ms: number) => vi.setSystemTime(Date.now() + ms)

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 30, 12) })
  await Promise.all(NOMES_TABELAS.map((t) => db.table(t).clear()))
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('cotações pela internet', () => {
  it('só pede tickers que vêm em euros', () => {
    expect(['SXR8.DE', ' btc-eur ', 'CI-PRIME', 'AAPL', 'VOD.L', ''].map(fonteDe)).toEqual(['bolsa', 'cripto', 'fundo', null, null, null])
  })
  it('pede as ações todas de uma vez, sem chave, e não mexe no ativo', async () => {
    await ativo('SXR8.DE'); await ativo('SXR8.DE'); await ativo('ADB.DE'); await ativo('BTC-EUR'); await ativo('OUTRO', 126)
    const antes = await vivos('ativos')
    const f = rede({ tradingview: bolsa({ SXR8: 755.94, ADB: 192.84 }), 'BTC-EUR': { data: { amount: '45856' } } })
    expect(await atualizarCotacoes()).toBe('')
    expect(f).toHaveBeenCalledTimes(2)
    expect(JSON.parse(f.mock.calls[0]![1]!.body as string).symbols.tickers).toEqual(expect.arrayContaining(['XETR:SXR8', 'XETR:ADB']))
    expect(await precos()).toEqual({ 'SXR8.DE': 755.94, 'ADB.DE': 192.84, 'BTC-EUR': 45856, OUTRO: 126 })
    expect((await definicao<Cotacoes>(COTACOES, {}))['ADB.DE']!.dia).toBe('2026-12-30')
    expect(await vivos('ativos')).toEqual(antes)
  })
  it('um preço pedido antes do fecho é trocado pelo do fecho no mesmo dia', async () => {
    await ativo('ADB.DE')
    rede({ tradingview: bolsa({ ADB: 191.1 }, '2026-12-29') }); await atualizarCotacoes()
    passar(6 * 3_600_000)
    rede({ tradingview: bolsa({ ADB: 192.84 }) }); await atualizarCotacoes()
    expect(await precos()).toEqual({ 'ADB.DE': 192.84 })
  })
  it('sem rede mantém o último preço e volta a pedir depois', async () => {
    await ativo('SXR8.DE')
    rede({ tradingview: bolsa({ SXR8: 700 }) }); await atualizarCotacoes()
    passar(16 * 60_000)
    rede({ tradingview: new TypeError('offline') })
    expect(await atualizarCotacoes()).toMatch(/Sem ligação/)
    expect(await precos()).toEqual({ 'SXR8.DE': 700 })
    rede({ tradingview: bolsa({ SXR8: 710 }) })
    expect(await atualizarCotacoes()).toBe('')
    expect(await precos()).toEqual({ 'SXR8.DE': 710 })
  })
  it('sozinha pede de 15 em 15 minutos; o botão pede sempre', async () => {
    await ativo('SXR8.DE'); await ativo('BTC-EUR')
    const f = rede({ tradingview: bolsa({ SXR8: 700 }), BTC: { data: { amount: '1' } } })
    await atualizarCotacoes(); await atualizarCotacoes()
    expect(f).toHaveBeenCalledTimes(2)
    await atualizarCotacoes(true)
    expect(f).toHaveBeenCalledTimes(4)
    passar(16 * 60_000); await atualizarCotacoes()
    expect(f).toHaveBeenCalledTimes(6)
  })
  it('se a bolsa falhar, a cripto atualiza na mesma', async () => {
    await ativo('A.DE'); await ativo('BTC-EUR')
    rede({ BTC: { data: { amount: '9' } } })
    expect(await atualizarCotacoes()).toMatch(/Ficam os últimos preços/)
    expect(await precos()).toEqual({ 'A.DE': 10, 'BTC-EUR': 9 })
  })
  it('um ticker desconhecido, ou noutra moeda, fica com o preço que tinha', async () => {
    await ativo('ZZZ.DE'); await ativo('USD.DE')
    rede({ tradingview: bolsa({ USD: 5 }, '2026-12-30', 'USD') })
    expect(await atualizarCotacoes()).toBe('')
    expect(await precos()).toEqual({ 'ZZZ.DE': 10, 'USD.DE': 10 })
    expect((await definicao<Cotacoes>(COTACOES, {}))['ZZZ.DE']!.preco).toBe(0)
  })
  it('apaga a chave da fonte antiga', async () => {
    await definir('financas.chaveCotacoes', 'x')
    rede({}); await atualizarCotacoes()
    expect(await definicao('financas.chaveCotacoes', 'y')).toBe('')
  })
  it('o PPR vem do ficheiro publicado com a app, sem chave, e o mesmo valor não passa por cima do escrito à mão', async () => {
    const id = await ativo('CI-PRIME', 100)
    const f = rede({ 'fundos.json': { 'CI-PRIME': { preco: 127.5, dia: '2026-12-29' } } })
    expect(await atualizarCotacoes()).toBe('')
    expect(f.mock.calls[0]![0]).toBe('./fundos.json')
    expect(await precos()).toEqual({ 'CI-PRIME': 127.5 })
    passar(60_000)
    await alterar('ativos', id, { preco: 128, precoEm: new Date().toISOString() } as Partial<Ativo>)
    passar(16 * 60_000); await atualizarCotacoes()
    expect(f).toHaveBeenCalledTimes(2)
    expect(await precos()).toEqual({ 'CI-PRIME': 128 })
  })
  it('sem o ficheiro do PPR fica o último preço e avisa', async () => {
    await ativo('CI-PRIME', 100)
    rede({})
    expect(await atualizarCotacoes()).toMatch(/Ficam os últimos preços/)
    expect(await precos()).toEqual({ 'CI-PRIME': 100 })
  })
  it('um preço escrito à mão depois da cotação ganha', async () => {
    const id = await ativo('SXR8.DE')
    rede({ tradingview: bolsa({ SXR8: 700 }) }); await atualizarCotacoes()
    passar(60_000)
    await alterar('ativos', id, { preco: 5, precoEm: new Date().toISOString() } as Partial<Ativo>)
    expect(await precos()).toEqual({ 'SXR8.DE': 5 })
  })
})
