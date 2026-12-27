import { describe, expect, it } from 'vitest'
import type { Tarefa } from '../base/tipos'
import { partesDoDia, percentagem, proximasDatas } from './dia'

const DIA = '2026-12-27'
const reg = { updatedAt: '', deletedAt: null }
const tarefa = (titulo: string, estado: Tarefa['estado'], prazo = DIA): Tarefa => ({ ...reg, id: titulo, titulo, estado, prazo, prioridade: 'Média', categoria: '', notas: '' })
const BASE = { dia: DIA, prioridades: [], tarefas: [], habitos: [0, 0] as [number, number], copos: 0, metaCopos: 12, sono: undefined, metaSono: 7, treinouHoje: false, treinosSemana: 0, alvoTreinos: 6 }

describe('anel do dia', () => {
  it('junta prioridades e tarefas de hoje sem contar duas vezes a mesma', () => {
    const partes = partesDoDia({ ...BASE, prioridades: [{ texto: 'A', feito: true }, { texto: '', feito: false }], tarefas: [tarefa('A', 'Feita'), tarefa('B', 'Por fazer'), tarefa('C', 'Feita', '2026-12-28')] })
    expect(partes.find((p) => p.nome === 'Tarefas')).toEqual({ nome: 'Tarefas', feito: 1, total: 2 })
  })
  it('sem hábitos nem tarefas essas partes não contam, e cada parte pesa o mesmo', () => {
    const partes = partesDoDia({ ...BASE, copos: 6, sono: 7.5 })
    expect(partes.map((p) => p.nome)).toEqual(['Água', 'Sono', 'Treino'])
    expect(percentagem(partes)).toBe(50) // água 0,5 · sono 1 · treino 0
  })
  it('com a meta de treinos da semana cumprida, o descanso não baixa o anel', () => {
    expect(partesDoDia({ ...BASE, treinosSemana: 6 }).some((p) => p.nome === 'Treino')).toBe(false)
  })
})

describe('datas a chegar', () => {
  const datas = [{ ...reg, id: '1', titulo: 'Aniversário', data: '1990-01-02', anual: true }, { ...reg, id: '2', titulo: 'Exame', data: '2027-01-10', anual: false }, { ...reg, id: '3', titulo: 'Passado', data: '2026-01-01', anual: false }]
  const marcos = [{ ...reg, id: 'm', titulo: 'Entrega', area: '', data: '2026-12-30', feito: false }, { ...reg, id: 'n', titulo: 'Feito', area: '', data: '2026-12-31', feito: true }]
  it('ordena datas, marcos por cumprir e viagens, e repete as anuais', () => {
    expect(proximasDatas(DIA, datas, marcos, []).map((x) => [x.titulo, x.dia])).toEqual([['Entrega', '2026-12-30'], ['Aniversário', '2027-01-02'], ['Exame', '2027-01-10']])
  })
  it('29 de fevereiro passa para 28 nos anos comuns', () => {
    expect(proximasDatas('2027-01-01', [{ ...reg, id: '4', titulo: 'Bissexto', data: '2000-02-29', anual: true }], [], [])[0]!.dia).toBe('2027-02-28')
  })
})
