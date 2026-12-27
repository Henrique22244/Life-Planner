import { beforeEach, expect, it } from 'vitest'
import { apagar, criar, db, NOMES_TABELAS, vivos } from '../base/db'
import { juntarHabitosNovos } from './habitosNovos'

const nomes = async () => (await vivos('habitos')).sort((a, b) => a.ordem - b.ordem).map((h) => h.nome)
beforeEach(() => Promise.all(NOMES_TABELAS.map((t) => db.table(t).clear())))

it('junta os quatro a seguir aos que já existem, uma só vez, e um apagado não volta', async () => {
  await criar('habitos', { nome: 'Ler', metaSemana: 7, ordem: 4 })
  await Promise.all([juntarHabitosNovos(), juntarHabitosNovos()])
  expect(await nomes()).toEqual(['Ler', 'Skin care matinal', 'Skin care noturna', 'Treino', 'Preparar agenda do dia seguinte'])
  await apagar('habitos', (await vivos('habitos')).find((h) => h.nome === 'Skin care noturna')!.id)
  await juntarHabitosNovos()
  expect(await nomes()).toEqual(['Ler', 'Skin care matinal', 'Treino', 'Preparar agenda do dia seguinte'])
})
it('não repete um hábito que já lá está', async () => {
  await criar('habitos', { nome: ' treino ', metaSemana: 4, ordem: 1 })
  await juntarHabitosNovos()
  expect((await nomes()).filter((n) => n.trim().toLowerCase() === 'treino')).toHaveLength(1)
})
it('num aparelho vazio espera pela importação', async () => {
  await juntarHabitosNovos()
  expect(await nomes()).toEqual([])
})
