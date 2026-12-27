import { beforeEach, describe, expect, it } from 'vitest'
import { alterar, apagar, criar, db, NOMES_TABELAS } from './db'
import { aplicar, exportar, lerFicheiro, vence, VERSAO_FICHEIRO } from './sync'
import type { Tarefa } from './tipos'

const limpar = () => Promise.all(NOMES_TABELAS.map((t) => db.table(t).clear()))
const base = { prazo: '', prioridade: 'Alta', categoria: '', estado: 'Por fazer', notas: '' } as const
const tarefa = (id: string, titulo: string, updatedAt: string, deletedAt: string | null = null): Tarefa =>
  ({ ...base, id, titulo, updatedAt, deletedAt })

const ID = '11111111-1111-4111-8111-111111111111'
const T1 = '2027-01-01T10:00:00.000Z'
const T2 = '2027-01-01T11:00:00.000Z'
const ficheiro = (tarefas: unknown[]) =>
  JSON.stringify({ app: 'vida', versao: VERSAO_FICHEIRO, exportadoEm: T2, comFotos: true, tabelas: { tarefas } })

beforeEach(limpar)

describe('registos', () => {
  it('têm id UUID, updatedAt e deletedAt', async () => {
    const id = await criar('tarefas', { ...base, titulo: 'a' })
    const r = await db.tarefas.get(id)
    expect(r!.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    expect(Date.parse(r!.updatedAt)).not.toBeNaN()
    expect(r!.deletedAt).toBeNull()
  })
  it('cada alteração tem uma hora posterior à anterior', async () => {
    const id = await criar('tarefas', { ...base, titulo: 'a' })
    const antes = (await db.tarefas.get(id))!.updatedAt
    await alterar('tarefas', id, { titulo: 'b' })
    expect((await db.tarefas.get(id))!.updatedAt > antes).toBe(true)
  })
})

describe('alterações seguidas', () => {
  it('duas mudanças por função ao mesmo tempo não se anulam', async () => {
    const id = await criar('tarefas', { ...base, titulo: 'a' })
    await Promise.all([alterar('tarefas', id, (t) => ({ titulo: `${t.titulo}b` })), alterar('tarefas', id, (t) => ({ titulo: `${t.titulo}c` }))])
    expect((await db.tarefas.get(id))!.titulo).toHaveLength(3)
  })
})

describe('conflitos', () => {
  it('ganha o updatedAt mais recente, seja qual for o lado', async () => {
    await db.tarefas.put(tarefa(ID, 'antiga', T1))
    await aplicar(lerFicheiro(ficheiro([tarefa(ID, 'nova', T2)])))
    expect((await db.tarefas.get(ID))!.titulo).toBe('nova')
    await aplicar(lerFicheiro(ficheiro([tarefa(ID, 'antiga', T1)])))
    expect((await db.tarefas.get(ID))!.titulo).toBe('nova')
  })
  it('uma eliminação mais recente apaga, e uma edição mais recente recupera', async () => {
    await db.tarefas.put(tarefa(ID, 'a', T1))
    await aplicar(lerFicheiro(ficheiro([tarefa(ID, 'a', T2, T2)])))
    expect((await db.tarefas.get(ID))!.deletedAt).toBe(T2)
    const T3 = '2027-01-01T12:00:00.000Z'
    await aplicar(lerFicheiro(ficheiro([tarefa(ID, 'editada', T3)])))
    expect((await db.tarefas.get(ID))!.deletedAt).toBeNull()
  })
  it('em empate, os dois aparelhos escolhem o mesmo', () => {
    const a = tarefa(ID, 'a', T1)
    const b = tarefa(ID, 'b', T1)
    expect(vence(a, b)).not.toBe(vence(b, a))
    expect(vence(a, { ...a })).toBe(false)
  })
  it('dois aparelhos ficam iguais depois de trocarem ficheiros nos dois sentidos', async () => {
    await db.tarefas.put(tarefa(ID, 'windows', T2))
    const outro = '22222222-2222-4222-8222-222222222222'
    await db.tarefas.put(tarefa(outro, 'só no windows', T1))
    const doWindows = await exportar(true)
    await limpar()
    await db.tarefas.put(tarefa(ID, 'iphone', T1))
    const doIphone = await exportar(true)
    await aplicar(lerFicheiro(doWindows))
    const iphone = await db.tarefas.orderBy('id').toArray()
    await limpar()
    await db.tarefas.bulkPut([tarefa(ID, 'windows', T2), tarefa(outro, 'só no windows', T1)])
    await aplicar(lerFicheiro(doIphone))
    expect(await db.tarefas.orderBy('id').toArray()).toEqual(iphone)
    expect(iphone.map((t) => t.titulo)).toEqual(['windows', 'só no windows'])
  })
})

describe('importação', () => {
  it('conta criados, alterados e apagados, e à segunda vez nada muda', async () => {
    await db.tarefas.bulkPut([tarefa(ID, 'a', T1), tarefa('22222222-2222-4222-8222-222222222222', 'b', T1)])
    const f = lerFicheiro(ficheiro([
      tarefa(ID, 'a2', T2),
      tarefa('22222222-2222-4222-8222-222222222222', 'b', T2, T2),
      tarefa('33333333-3333-4333-8333-333333333333', 'c', T1),
    ]))
    expect(await aplicar(f, true)).toEqual({ criados: 1, alterados: 1, apagados: 1 })
    expect((await db.tarefas.get(ID))!.titulo).toBe('a')
    await aplicar(f)
    expect(await aplicar(f)).toEqual({ criados: 0, alterados: 0, apagados: 0 })
  })
  it.each([
    ['texto que não é JSON', 'olá'],
    ['JSON de outra app', '{"versao":1}'],
    ['registo sem id UUID', ficheiro([tarefa('x', 'a', T1)])],
    ['registo sem hora válida', ficheiro([tarefa(ID, 'a', 'ontem')])],
  ])('recusa %s sem alterar dados', async (_nome, texto) => {
    await db.tarefas.put(tarefa(ID, 'a', T1))
    expect(() => lerFicheiro(texto)).toThrow(/não é/)
    expect(await db.tarefas.count()).toBe(1)
  })
  it('pede para atualizar a app se o ficheiro for de uma versão mais recente', () => {
    const f = JSON.parse(ficheiro([]))
    expect(() => lerFicheiro(JSON.stringify({ ...f, versao: VERSAO_FICHEIRO + 1 }))).toThrow(/Atualiza a app/)
  })
  it('exportar sem fotos não apaga as fotos do outro aparelho', async () => {
    const id = await criar('fotos', { viagemId: ID, legenda: '', imagem: 'data:x' })
    const semFotos = await exportar(false)
    expect(semFotos).not.toContain('data:x')
    await aplicar(lerFicheiro(semFotos))
    expect((await db.fotos.get(id))!.imagem).toBe('data:x')
  })
  it('apagar uma foto liberta a imagem mas exporta a eliminação, mesmo sem fotos', async () => {
    const id = await criar('fotos', { viagemId: ID, legenda: '', imagem: 'data:x' })
    await apagar('fotos', id)
    const f = lerFicheiro(await exportar(false))
    expect(f.tabelas.fotos).toHaveLength(1)
    expect((await db.fotos.get(id))!.imagem).toBe('')
  })
})
