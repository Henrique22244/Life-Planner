import { beforeEach, describe, expect, it } from 'vitest'
import { criar, db } from '../base/db'
import type { Livro } from '../base/tipos'
import { uuidDe } from '../base/uuid'
import { lombada, marcarPagina, porAno, terminar } from './regras'

const DIA = '2027-01-10'
const base = { titulo: 'A', autor: '', paginas: 200, pagina: 0, estado: 'Por ler', inicio: '', fim: '', nota: 0, resumo: '', frase: '', cor: '' } as const
const leitura = async () => (await db.diario.get(uuidDe(`diario:${DIA}|leitura`)))?.numero

describe('leitura', () => {
  beforeEach(async () => { await db.livros.clear(); await db.diario.clear() })
  it('soma as páginas do dia, de vários livros, e corrige ao recuar', async () => {
    const [a, b] = [await criar('livros', base), await criar('livros', { ...base, pagina: 50, estado: 'A ler' })]
    await marcarPagina(a, 20, DIA)
    await marcarPagina(b, 65, DIA)
    expect(await leitura()).toBe(35)
    await marcarPagina(a, 12, DIA)
    expect(await leitura()).toBe(27)
    expect(await db.livros.get(a)).toMatchObject({ pagina: 12, estado: 'A ler', inicio: DIA })
  })
  it('não passa do fim do livro nem fica abaixo de zero', async () => {
    const id = await criar('livros', base)
    await marcarPagina(id, 999, DIA)
    expect((await db.livros.get(id))!.pagina).toBe(200)
    await marcarPagina(id, -5, DIA)
    expect([(await db.livros.get(id))!.pagina, await leitura()]).toEqual([0, 0])
  })
  it('terminar conta o que faltava e põe o livro na estante', async () => {
    const id = await criar('livros', { ...base, pagina: 180, estado: 'A ler', inicio: '2027-01-01' })
    await terminar(id, DIA)
    expect(await db.livros.get(id)).toMatchObject({ estado: 'Lido', fim: DIA, inicio: '2027-01-01', pagina: 200 })
    expect(await leitura()).toBe(20)
  })
})

describe('estante', () => {
  const l = (id: string, extra: Partial<Livro>): Livro => ({ ...base, id, updatedAt: '', deletedAt: null, ...extra })
  it('uma prateleira por ano, só com os lidos', () => {
    const r = porAno([l('a', { estado: 'Lido', fim: '2026-03-01' }), l('b', { estado: 'A ler' }), l('c', { estado: 'Lido', fim: '2027-01-02' }), l('d', { estado: 'Lido', fim: '2026-01-01' })])
    expect(r.map(([ano, ls]) => [ano, ls.map((x) => x.id)])).toEqual([['2027', ['c']], ['2026', ['d', 'a']]])
  })
  it('mais páginas dão uma lombada mais grossa, dentro de limites', () => {
    const g = (paginas: number | null) => lombada(l('x', { paginas })).largura
    expect(g(50)).toBe(28)
    expect(g(400)).toBeGreaterThan(g(200))
    expect(g(3000)).toBe(58)
    expect(g(null)).toBeGreaterThan(28)
  })
})
