import { beforeEach, describe, expect, it } from 'vitest'
import { alterar, apagar, criar, db, NOMES_TABELAS, vivos } from '../base/db'
import { datasEmFalta, lancarFixas } from './recorrentes'

beforeEach(async () => { await Promise.all(NOMES_TABELAS.map((t) => db.table(t).clear())) })
const RENDA = { tipo: 'despesa' as const, categoria: 'Casa', descricao: 'Renda', valor: 500, desde: '2027-01-31' }

describe('despesas que se repetem', () => {
  it('uma por mês, no mesmo dia ou no último dia do mês', () => {
    expect(datasEmFalta('2027-01-31', '2027-04-15')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31'])
    expect(datasEmFalta('2027-02-01', '2027-01-15')).toEqual([])
  })
  it('lança o que falta uma só vez, como despesa fixa', async () => {
    await criar('fixas', RENDA)
    await Promise.all([lancarFixas('2027-02-28'), lancarFixas('2027-02-28')])
    const m = await vivos('movimentos')
    expect(m.map((x) => [x.data, x.valor, x.natureza, x.categoria]).sort()).toEqual([['2027-01-31', 500, 'fixa', 'Casa'], ['2027-02-28', 500, 'fixa', 'Casa']])
  })
  it('não ressuscita um lançamento apagado nem desfaz um alterado', async () => {
    await criar('fixas', RENDA)
    await lancarFixas('2027-02-28')
    const [a, b] = (await vivos('movimentos')).sort((x, y) => x.data.localeCompare(y.data))
    await apagar('movimentos', a!.id)
    await alterar('movimentos', b!.id, { valor: 520 })
    await lancarFixas('2027-02-28')
    expect((await vivos('movimentos')).map((x) => x.valor)).toEqual([520])
  })
  it('o lançamento automático perde para uma alteração feita à mão noutro aparelho', async () => {
    await criar('fixas', RENDA)
    await lancarFixas('2027-01-31')
    expect((await vivos('movimentos'))[0]!.updatedAt).toBe('2027-01-31T00:00:00.000Z')
    expect((await db.movimentos.count())).toBe(1)
  })
})
