import { beforeEach, describe, expect, it } from 'vitest'
import { alterar, apagar, db, vivos } from '../base/db'
import { alterarSeguintes, apagarSeguintes, copiarSemanaAnterior, datasDaSerie, gravarBloco } from './blocos'

const AULA = { titulo: 'Aula', data: '2027-01-04', inicio: '09:00', fim: '11:00', tipo: 'Compromisso' } as const // segunda
const todos = async () => (await vivos('blocos')).sort((a, b) => a.data.localeCompare(b.data) || a.inicio.localeCompare(b.inicio))
const datas = async () => (await todos()).map((b) => b.data)

describe('blocos que se repetem', () => {
  beforeEach(() => db.blocos.clear())
  it('as datas de cada repetição, até ao dia pedido inclusive', () => {
    expect(datasDaSerie('2027-01-04', 'semana', '2027-01-18')).toEqual(['2027-01-11', '2027-01-18'])
    expect(datasDaSerie('2027-01-07', 'uteis', '2027-01-12')).toEqual(['2027-01-08', '2027-01-11', '2027-01-12'])
    expect(datasDaSerie('2027-01-04', 'dia', '2027-01-04')).toEqual([])
  })
  it('cria a série de uma vez, e sem repetição cria só um', async () => {
    await gravarBloco(undefined, AULA, 'semana', '2027-01-18')
    expect(await datas()).toEqual(['2027-01-04', '2027-01-11', '2027-01-18'])
    expect(new Set((await todos()).map((b) => b.serie)).size).toBe(1)
    await db.blocos.clear()
    await gravarBloco(undefined, AULA, '', '')
    expect((await todos())[0]!.serie).toBeUndefined()
  })
  it('um bloco que já existia passa a repetir-se sem se duplicar', async () => {
    await gravarBloco(undefined, AULA, '', '')
    await gravarBloco((await todos())[0]!.id, AULA, 'semana', '2027-01-11')
    expect(await datas()).toEqual(['2027-01-04', '2027-01-11'])
  })
  it('recusa uma repetição sem fim ou com mais de um ano', async () => {
    await expect(gravarBloco(undefined, AULA, 'semana', '')).rejects.toThrow()
    await expect(gravarBloco(undefined, AULA, 'semana', '2027-01-04')).rejects.toThrow()
    await expect(gravarBloco(undefined, AULA, 'dia', '2029-01-01')).rejects.toThrow()
    expect(await todos()).toHaveLength(0)
  })
  it('mudar ou apagar este e os seguintes não toca nos anteriores', async () => {
    await gravarBloco(undefined, AULA, 'semana', '2027-01-18')
    const segundo = (await todos())[1]!
    await alterarSeguintes(segundo, { ...AULA, data: '2027-01-12', inicio: '10:00' })
    expect((await todos()).map((b) => [b.data, b.inicio])).toEqual([['2027-01-04', '09:00'], ['2027-01-12', '10:00'], ['2027-01-19', '10:00']])
    await apagarSeguintes((await todos())[1]!)
    expect(await datas()).toEqual(['2027-01-04'])
  })
})

describe('copiar a semana anterior', () => {
  beforeEach(() => db.blocos.clear())
  it('copia para os mesmos dias da semana, uma só vez', async () => {
    await gravarBloco(undefined, AULA, '', '')
    await gravarBloco(undefined, { ...AULA, titulo: 'Treino', data: '2027-01-10', tipo: 'Treino' }, '', '')
    expect(await copiarSemanaAnterior('2027-01-13')).toBe(2)
    expect(await copiarSemanaAnterior('2027-01-13')).toBe(0)
    expect(await datas()).toEqual(['2027-01-04', '2027-01-10', '2027-01-11', '2027-01-17'])
  })
  it('não repõe uma cópia que se moveu, mas volta a criar uma que se apagou', async () => {
    await gravarBloco(undefined, AULA, '', '')
    await copiarSemanaAnterior('2027-01-11')
    const copia = (await todos())[1]!
    await alterar('blocos', copia.id, { inicio: '14:00', fim: '15:00' })
    expect(await copiarSemanaAnterior('2027-01-11')).toBe(0)
    await apagar('blocos', copia.id)
    expect(await copiarSemanaAnterior('2027-01-11')).toBe(1)
  })
  it('deixa as séries que já chegam a essa semana como estão, mesmo com um dia apagado', async () => {
    await gravarBloco(undefined, AULA, 'semana', '2027-01-11')
    await apagar('blocos', (await todos())[1]!.id)
    expect(await copiarSemanaAnterior('2027-01-11')).toBe(0)
    expect(await datas()).toEqual(['2027-01-04'])
  })
})
