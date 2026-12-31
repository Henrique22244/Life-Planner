import { beforeEach, describe, expect, it } from 'vitest'
import { alterar, apagar, db, NOMES_TABELAS, vivos } from '../base/db'
import { anos, comValores, patrimonio, projetar, resumoAtivos, totais, type DadosFinancas } from './calculo'
import { guardarMes } from './guardarMes'
import { importarCotacoes, importarFinancasAntigas } from './importar'

const antigo = JSON.stringify({
  config: { categorias_receita: ['Salário'], categorias_fixa: { Telefone: '' }, categorias_variavel: { Lazer: '' }, origens: ['Conta'] },
  objetivos: { taxa_poupanca_alvo_pct: 50 },
  anos: { 2026: { meses: {
    7: { receitas: [], despesas: [], conta_bancaria: 100, patrimonio_total: 900, valor_final: { A: 700 } },
    8: {
      receitas: [{ id: 'r1', categoria: 'Salário', valor: 1000, data: '2026-08-01' }],
      despesas: [{ id: 'd1', tipo: 'fixa', categoria: 'Telefone', valor: 20, data: '2026-08-03' }, { id: 'd2', tipo: 'variavel', categoria: 'Lazer', valor: 80, data: '' }],
      conta_bancaria: 500, patrimonio_total: null, valor_final: { A: 800, B: 50 },
    },
    9: { receitas: [], despesas: [], conta_bancaria: 600, patrimonio_total: null, valor_final: {} },
  } } },
  carteiras: [
    { id: 'c1', nome: 'ETF', ativos: [{ id: 'a1', nome: 'Mundo', ticker: 'M', preco_atual: 10, aportes: [{ id: 'p1', data: '2026-08-05', valor: 300, unidades: 40 }], dividendos_lista: [{ id: 'v1', data: '2026-08-09', valor: 5 }] }] },
    { id: 'c2', nome: 'Cashback', especial: 'cashback', ativos: [{ id: 'a2', nome: 'Cash', ticker: 'M', preco_atual: 10, aportes: [{ id: 'p1', data: '2026-08-06', valor: 9, unidades: 1 }] }] },
  ],
})
const ler = async (): Promise<DadosFinancas> => ({
  movimentos: await vivos('movimentos'), carteiras: await vivos('carteiras'), ativos: await vivos('ativos'),
  aportes: await vivos('aportes'), dividendos: await vivos('dividendos'), meses: await vivos('meses'),
})

beforeEach(async () => {
  await Promise.all(NOMES_TABELAS.map((t) => db.table(t).clear()))
  await importarFinancasAntigas(antigo)
})

describe('totais', () => {
  it('dividendos contam como receita e o cashback não conta como investimento', async () => {
    expect(totais(await ler(), '2026-08')).toMatchObject({ receitas: 1005, fixas: 20, variaveis: 80, despesas: 100, investido: 300, poupanca: 905, liquido: 605 })
  })
  it('património: valor antigo à mão, conta + posições, e preços atuais só no mês em curso', async () => {
    const d = await ler()
    expect(patrimonio(d, '2026-07')).toBe(900)
    expect(patrimonio(d, '2026-08')).toBe(1350)
    expect(patrimonio(d, '2026-09', '2026-09')).toBe(600 + 41 * 10)
    expect(patrimonio(d, '2026-09', '2026-10')).toBeNull()
    expect(patrimonio(d, '2027-01')).toBeNull()
  })
  it('património do mês: soma do valor final de cada ativo com a conta', async () => {
    const d = await ler()
    const m = { ...d.meses[0]!, mes: '2027-01', conta: 500.1, patrimonioManual: null, ...comValores(d, { a: 800.25, b: 50, c: null }, undefined, false) }
    expect(m).toMatchObject({ posicoes: 850.25, valores: { a: 800.25, b: 50 } })
    expect(patrimonio({ ...d, meses: [m] }, '2027-01', '2027-06')).toBeCloseTo(1350.35)
  })
  it('sem valores por ativo mantém o total antigo, e sem ativos conta só a conta', async () => {
    const d = await ler()
    expect(comValores(d, {}, { posicoes: 850 }, true)).toEqual({ posicoes: 850 })
    expect(comValores(d, { a: null }, { posicoes: 850, valores: { a: 850 } }, false)).toEqual({ posicoes: null, valores: {} })
    expect(comValores({ ...d, ativos: [] }, {}, undefined, true)).toEqual({ posicoes: 0, valores: {} })
  })
  it('um valor guardado não muda com o preço; os outros continuam a seguir', async () => {
    const [a, b] = (await ler()).ativos.sort((x, y) => y.nome.localeCompare(x.nome)) // Mundo: 40 unidades; Cash: 1
    await guardarMes(await ler(), '2026-12', true, { valores: { [a!.id]: 412.5 } })
    await guardarMes(await ler(), '2026-12', true, { conta: 100 })
    expect(patrimonio(await ler(), '2026-12', '2026-12')).toBe(100 + 412.5 + 10)
    await alterar('ativos', a!.id, { preco: 99 }); await alterar('ativos', b!.id, { preco: 20 })
    const d = await ler()
    expect(d.meses.find((m) => m.mes === '2026-12')!.valores).toEqual({ [a!.id]: 412.5 })
    expect(patrimonio(d, '2026-12', '2026-12')).toBe(100 + 412.5 + 20)
    // Passado o mês, fica o total do momento em que se guardou.
    expect(patrimonio(d, '2026-12', '2027-03')).toBe(100 + 412.5 + 10)
  })
  it('dois valores guardados ao mesmo tempo ficam os dois', async () => {
    const d = await ler()
    await Promise.all([guardarMes(d, '2026-12', true, { valores: { x: 1 } }), guardarMes(d, '2026-12', true, { valores: { y: 2 } }), guardarMes(d, '2026-12', true, { notas: 'n' })])
    expect((await ler()).meses.find((m) => m.mes === '2026-12')).toMatchObject({ valores: { x: 1, y: 2 }, notas: 'n' })
  })
  it('o ano de 2027 existe mesmo sem movimentos', async () => {
    expect(anos(await ler())).toContain(2027)
  })
  it('projeta com juro composto', () => {
    expect(projetar(1000, 100, 0, 2)).toEqual([1000, 1100, 1200])
    expect(projetar(1000, 0, 12, 1)[1]).toBeCloseTo(1010)
  })
})

describe('importar a app antiga', () => {
  it('repetir não duplica, não desfaz edições nem recupera o que foi apagado', async () => {
    const [m1, m2] = await vivos('movimentos')
    await alterar('movimentos', m1!.id, { valor: 1 })
    await apagar('movimentos', m2!.id)
    expect(await importarFinancasAntigas(antigo)).toBe(0)
    expect((await db.movimentos.get(m1!.id))!.valor).toBe(1)
    expect(await vivos('movimentos')).toHaveLength(2)
  })
  it('recusa outro ficheiro', async () => {
    await expect(importarFinancasAntigas('{"a":1}')).rejects.toThrow(/não é o dados.json/)
  })
})

describe('cotações', () => {
  it('atualiza pelo ticker e mantém o preço de quem não vem no ficheiro', async () => {
    const r = await importarCotacoes(JSON.stringify({ precos: { M: { preco: 12, hora: '2027-01-05T10:00' } } }))
    expect(r).toEqual({ atualizados: 2, semPreco: [] })
    const d = await ler()
    expect(resumoAtivos(d, d.ativos).valor).toBe(41 * 12)
    expect(await importarCotacoes('{"precos":{}}')).toEqual({ atualizados: 0, semPreco: ['Mundo', 'Cash'] })
    expect((await ler()).ativos.every((a) => a.preco === 12)).toBe(true)
  })
})
