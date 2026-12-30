import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alterar, criar, db, definicao, definir, NOMES_TABELAS, vivos } from '../base/db'
import type { Ativo } from '../base/tipos'
import { atualizarCotacoes, CHAVE_COTACOES, comCotacoes, COTACOES, fonteDe, type Cotacoes } from './cotacoes'

const ativo = (ticker: string, preco = 10, precoEm = '2026-01-01T10:00') => criar('ativos', { carteiraId: 'c', nome: ticker, ticker, preco, precoEm })
const precos = async () => Object.fromEntries(comCotacoes(await vivos('ativos'), await definicao<Cotacoes>(COTACOES, {})).map((a) => [a.ticker, a.preco]))
const serie = (preco: string) => ({ 'Time Series (Daily)': { '2026-12-28': { '4. close': '1.0000' }, '2026-12-29': { '4. close': preco } } })
/** Responde a cada endereço conforme o ticker que lá vem; um Error simula a falta de rede. */
const rede = (respostas: Record<string, unknown>) => {
  const f = vi.fn(async (url: string) => {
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
  await definir(CHAVE_COTACOES, 'x')
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('cotações pela internet', () => {
  it('só pede tickers que vêm em euros', () => {
    expect(['SXR8.DE', ' btc-eur ', 'CI-PRIME', 'AAPL', 'VOD.L', ''].map(fonteDe)).toEqual(['bolsa', 'cripto', 'fundo', null, null, null])
  })
  it('usa o último fecho, pede cada ticker uma vez e não mexe no ativo', async () => {
    await ativo('SXR8.DE'); await ativo('SXR8.DE'); await ativo('BTC-EUR'); await ativo('OUTRO', 126)
    const antes = await vivos('ativos')
    const f = rede({ 'SXR8.DEX': serie('755.94'), 'BTC-EUR': { data: { amount: '45856' } } })
    expect(await atualizarCotacoes(0)).toBe('')
    expect(f).toHaveBeenCalledTimes(2)
    expect(await precos()).toEqual({ 'SXR8.DE': 755.94, 'BTC-EUR': 45856, OUTRO: 126 })
    expect(await vivos('ativos')).toEqual(antes)
  })
  it('sem rede mantém o último preço e volta a pedir depois', async () => {
    await ativo('SXR8.DE')
    rede({ SXR8: serie('700') }); await atualizarCotacoes(0)
    passar(86_400_000)
    rede({ SXR8: new TypeError('offline') })
    expect(await atualizarCotacoes(0)).toMatch(/Sem ligação/)
    expect(await precos()).toEqual({ 'SXR8.DE': 700 })
    rede({ SXR8: serie('710') })
    expect(await atualizarCotacoes(0)).toBe('')
    expect(await precos()).toEqual({ 'SXR8.DE': 710 })
  })
  it('ações uma vez por dia, cripto de 15 em 15 minutos', async () => {
    await ativo('SXR8.DE'); await ativo('BTC-EUR')
    const f = rede({ SXR8: serie('700'), BTC: { data: { amount: '1' } } })
    await atualizarCotacoes(0); await atualizarCotacoes(0)
    expect(f).toHaveBeenCalledTimes(2)
    passar(16 * 60_000); await atualizarCotacoes(0)
    expect(f).toHaveBeenCalledTimes(3)
    passar(86_400_000); await atualizarCotacoes(0)
    expect(f).toHaveBeenCalledTimes(5)
  })
  it('no limite diário para as ações, guarda o que já veio e ainda atualiza a cripto', async () => {
    await ativo('A.DE'); await ativo('B.DE'); await ativo('C.DE'); await ativo('BTC-EUR')
    const f = rede({ 'A.DEX': serie('5'), 'B.DEX': { Information: 'rate limit is 25 requests per day' }, 'C.DEX': serie('7'), BTC: { data: { amount: '9' } } })
    expect(await atualizarCotacoes(0)).toMatch(/25 por dia/)
    expect(f).toHaveBeenCalledTimes(3)
    expect(await precos()).toEqual({ 'A.DE': 5, 'B.DE': 10, 'C.DE': 10, 'BTC-EUR': 9 })
  })
  it('um ticker desconhecido fica com o preço que tinha e não volta a gastar pedidos nesse dia', async () => {
    await ativo('ZZZ.DE')
    const f = rede({ ZZZ: { 'Error Message': 'Invalid API call.' } })
    expect(await atualizarCotacoes(0)).toBe('')
    await atualizarCotacoes(0)
    expect(f).toHaveBeenCalledTimes(1)
    expect(await precos()).toEqual({ 'ZZZ.DE': 10 })
  })
  it('sem chave não pede ações', async () => {
    await definir(CHAVE_COTACOES, '')
    await ativo('SXR8.DE')
    const f = rede({ SXR8: serie('700') })
    await atualizarCotacoes(0)
    expect(f).not.toHaveBeenCalled()
  })
  it('o PPR vem do ficheiro publicado com a app, sem chave, e o mesmo valor não passa por cima do escrito à mão', async () => {
    await definir(CHAVE_COTACOES, '')
    const id = await ativo('CI-PRIME', 100)
    const f = rede({ 'fundos.json': { 'CI-PRIME': { preco: 127.5, dia: '2026-12-29' } } })
    expect(await atualizarCotacoes(0)).toBe('')
    expect(f.mock.calls[0]![0]).toBe('./fundos.json')
    expect(await precos()).toEqual({ 'CI-PRIME': 127.5 })
    passar(60_000)
    await alterar('ativos', id, { preco: 128, precoEm: new Date().toISOString() } as Partial<Ativo>)
    passar(16 * 60_000); await atualizarCotacoes(0)
    expect(f).toHaveBeenCalledTimes(2)
    expect(await precos()).toEqual({ 'CI-PRIME': 128 })
  })
  it('sem o ficheiro do PPR fica o último preço e avisa', async () => {
    await ativo('CI-PRIME', 100)
    rede({})
    expect(await atualizarCotacoes(0)).toMatch(/Ficam os últimos preços/)
    expect(await precos()).toEqual({ 'CI-PRIME': 100 })
  })
  it('um preço escrito à mão depois da cotação ganha', async () => {
    const id = await ativo('SXR8.DE')
    rede({ SXR8: serie('700') }); await atualizarCotacoes(0)
    passar(60_000)
    await alterar('ativos', id, { preco: 5, precoEm: new Date().toISOString() } as Partial<Ativo>)
    expect(await precos()).toEqual({ 'SXR8.DE': 5 })
  })
})
