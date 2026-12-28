import { beforeEach, describe, expect, it } from 'vitest'
import { hoje, somarDias } from '../base/datas'
import { alterar, criar, db, vivos } from '../base/db'
import type { Repete } from '../base/tipos'
import { alterarTarefa, concluidaEm, guardarPrioridade, lerPassos, marcarPrioridade, proximoPrazo } from './repetir'

const p = (prazo: string, repete: Repete, dia = prazo, diaMes?: number) => proximoPrazo({ prazo, repete, diaMes }, dia)

describe('data seguinte', () => {
  it('cada tipo de repetição', () => {
    expect(p('2026-12-28', 'dia')).toBe('2026-12-29')
    expect(p('2027-01-01', 'uteis')).toBe('2027-01-04') // sexta, segunda
    expect(p('2026-12-28', 'semana')).toBe('2027-01-04')
    expect(p('2026-12-28', 'quinzena')).toBe('2027-01-11')
    expect(p('2026-12-28', 'mes')).toBe('2027-01-28')
    expect(p('2028-02-29', 'ano')).toBe('2029-02-28')
  })
  it('o dia 31 volta a 31 depois de fevereiro', () => {
    expect(p('2027-01-31', 'mes')).toBe('2027-02-28')
    expect(p('2027-02-28', 'mes', '2027-02-28', 31)).toBe('2027-03-31')
  })
  it('feita com atraso não acumula, e feita antes do tempo mantém o ritmo', () => {
    expect(p('2026-12-07', 'semana', '2026-12-23')).toBe('2026-12-28')
    expect(p('2026-12-20', 'dia', '2026-12-27')).toBe('2026-12-28')
    expect(p('2026-12-31', 'semana', '2026-12-27')).toBe('2027-01-07')
  })
})

it('subtarefas: uma por linha, sem perder os vistos', () => {
  expect(lerPassos(' a \n\nb\nc', [{ texto: 'b', feito: true }, { texto: 'x', feito: true }])).toEqual([{ texto: 'a', feito: false }, { texto: 'b', feito: true }, { texto: 'c', feito: false }])
})

describe('concluir uma tarefa que se repete', () => {
  beforeEach(() => db.tarefas.clear())
  const nova = (repete: Repete) => criar('tarefas', { titulo: 'Regar', prazo: hoje(), prioridade: 'Alta', categoria: 'Casa', estado: 'Por fazer', notas: 'n', repete, passos: [{ texto: 'sala', feito: true }] })
  const abertas = async () => (await vivos('tarefas')).filter((t) => t.estado !== 'Feita')
  it('cria a seguinte uma só vez, com as subtarefas por fazer', async () => {
    const id = await nova('semana')
    expect(await alterarTarefa(id, { estado: 'Feita' })).toBe(somarDias(hoje(), 7))
    await alterarTarefa(id, { notas: 'outra' })
    const a = await abertas()
    expect(a).toHaveLength(1)
    expect(a[0]).toMatchObject({ titulo: 'Regar', categoria: 'Casa', prioridade: 'Alta', repete: 'semana', passos: [{ texto: 'sala', feito: false }] })
  })
  it('desfazer retira a seguinte, e voltar a concluir repõe-na', async () => {
    const id = await nova('dia')
    await alterarTarefa(id, { estado: 'Feita' })
    await alterarTarefa(id, { estado: 'Por fazer' })
    expect((await abertas()).map((t) => t.id)).toEqual([id])
    await alterarTarefa(id, { estado: 'Feita' })
    expect(await abertas()).toHaveLength(1)
  })
  it('desfazer não apaga uma seguinte que já foi editada', async () => {
    const id = await nova('dia')
    await alterarTarefa(id, { estado: 'Feita' })
    await alterar('tarefas', (await abertas())[0]!.id, { titulo: 'Regar tudo' })
    await alterarTarefa(id, { estado: 'Por fazer' })
    expect(await abertas()).toHaveLength(2)
  })
  it('uma tarefa sem repetição não cria nada', async () => {
    expect(await alterarTarefa(await nova(''), { estado: 'Feita' })).toBe('')
    expect(await vivos('tarefas')).toHaveLength(1)
  })
})

describe('data de conclusão e prioridades ligadas', () => {
  beforeEach(async () => { await db.tarefas.clear(); await db.diario.clear() })
  const nova = (titulo: string, repete: Repete = '') => criar('tarefas', { titulo, prazo: hoje(), prioridade: 'Alta', categoria: '', estado: 'Por fazer', notas: '', repete })
  const prio = async (data: string) => (await vivos('diario')).find((d) => d.data === data && d.chave === 'prioridade1')!

  it('guarda o dia em que se concluiu, e editar depois não o muda', async () => {
    const id = await nova('a')
    await alterarTarefa(id, { estado: 'Feita' })
    expect((await db.tarefas.get(id))!.feitaEm).toBe(hoje())
    await db.tarefas.update(id, { feitaEm: '2026-01-05' })
    await alterarTarefa(id, { notas: 'x' })
    expect(concluidaEm((await db.tarefas.get(id))!)).toBe('2026-01-05')
    await alterarTarefa(id, { estado: 'Por fazer' })
    expect((await db.tarefas.get(id))!.feitaEm).toBe('')
  })
  it('uma tarefa feita antes de haver data usa a última alteração que tinha', async () => {
    const id = await nova('a')
    await db.tarefas.update(id, { estado: 'Feita', updatedAt: '2026-01-05T12:00:00.000Z' })
    await alterarTarefa(id, { notas: 'x' })
    expect(concluidaEm((await db.tarefas.get(id))!)).toBe('2026-01-05')
  })
  it('escrever o título de uma tarefa por fazer liga a prioridade, e um texto livre não', async () => {
    const id = await nova('Estudar')
    await guardarPrioridade(hoje(), 'prioridade1', ' estudar ', false)
    expect((await prio(hoje())).tarefaId).toBe(id)
    await guardarPrioridade(hoje(), 'prioridade1', 'outra coisa', false)
    expect((await prio(hoje())).tarefaId).toBeUndefined()
  })
  it('marcar a prioridade conclui a tarefa, e desmarcar reabre-a', async () => {
    const id = await nova('Estudar')
    await guardarPrioridade(hoje(), 'prioridade1', 'Estudar', false)
    await marcarPrioridade(await prio(hoje()), true)
    expect((await db.tarefas.get(id))!.estado).toBe('Feita')
    expect((await prio(hoje())).numero).toBe(1)
    await marcarPrioridade(await prio(hoje()), false)
    expect((await db.tarefas.get(id))!.estado).toBe('Por fazer')
    expect((await prio(hoje())).numero).toBe(0)
  })
  it('concluir a tarefa marca as prioridades de hoje em diante, sem reescrever o passado', async () => {
    const id = await nova('Estudar')
    const ontem = somarDias(hoje(), -1)
    await guardarPrioridade(ontem, 'prioridade1', 'Estudar', false)
    await guardarPrioridade(hoje(), 'prioridade1', 'Estudar', false)
    await alterarTarefa(id, { estado: 'Feita' })
    expect([(await prio(ontem)).numero, (await prio(hoje())).numero]).toEqual([0, 1])
  })
})
