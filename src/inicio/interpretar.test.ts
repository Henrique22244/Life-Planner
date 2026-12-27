import { describe, expect, it } from 'vitest'
import { interpretar } from './interpretar'

const HOJE = '2026-12-27' // domingo
const CATS = { receita: ['Salário', 'Outros'], despesa: ['Supermercado', 'Restaurantes', 'Transportes', 'Lazer', 'Saúde', 'Casa', 'Outros'] }
const ler = (f: string) => interpretar(f, HOJE, CATS)

describe('adicionar com uma frase', () => {
  it('reconhece despesas e adivinha a categoria', () => {
    expect(ler('café 1,20')).toEqual({ tipo: 'despesa', valor: 1.2, categoria: 'Restaurantes', descricao: 'Café', data: HOJE })
    expect(ler('gasolina 40')).toMatchObject({ tipo: 'despesa', valor: 40, categoria: 'Transportes' })
    expect(ler('Continente 35,60€ ontem')).toMatchObject({ tipo: 'despesa', valor: 35.6, categoria: 'Supermercado', data: '2026-12-26' })
    expect(ler('gastei 12 em cinema')).toMatchObject({ tipo: 'despesa', valor: 12, categoria: 'Lazer', descricao: 'Cinema' })
  })
  it('reconhece receitas', () => {
    expect(ler('recebi 1200 salário')).toMatchObject({ tipo: 'receita', valor: 1200, categoria: 'Salário' })
  })
  it('com horas é um bloco na agenda', () => {
    expect(ler('estudar sexta 15h')).toEqual({ tipo: 'bloco', titulo: 'Estudar', data: '2027-01-01', inicio: '15:00', fim: '16:00' })
    expect(ler('reunião amanhã das 10h às 11h30')).toEqual({ tipo: 'bloco', titulo: 'Reunião', data: '2026-12-28', inicio: '10:00', fim: '11:30' })
    expect(ler('treino 18:30')).toMatchObject({ tipo: 'bloco', data: HOJE, inicio: '18:30', fim: '19:30' })
  })
  it('sem valor nem horas é uma tarefa, com ou sem prazo', () => {
    expect(ler('entregar relatório dia 5')).toEqual({ tipo: 'tarefa', titulo: 'Entregar relatório', prazo: '2027-01-05' })
    expect(ler('comprar prenda até 12/1')).toEqual({ tipo: 'tarefa', titulo: 'Comprar prenda', prazo: '2027-01-12' })
    expect(ler('ler capítulo 3')).toEqual({ tipo: 'tarefa', titulo: 'Ler capítulo 3', prazo: '' })
  })
  it('água', () => {
    expect(ler('2 copos')).toEqual({ tipo: 'agua', copos: 2 })
    expect(ler('garrafa de água')).toEqual({ tipo: 'agua', copos: 2 })
    expect(ler('água')).toEqual({ tipo: 'agua', copos: 1 })
  })
  it('vazio não é nada', () => {
    expect(ler('   ')).toBeNull()
  })
})
