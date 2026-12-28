import Dexie, { type EntityTable } from 'dexie'
import type * as T from './tipos'
import { uuidDe } from './uuid'

export interface Tabelas {
  tarefas: T.Tarefa
  blocos: T.Bloco
  diario: T.Diario
  habitos: T.Habito
  objetivos: T.Objetivo
  marcos: T.Marco
  semanas: T.Semana
  textos: T.Texto
  movimentos: T.Movimento
  carteiras: T.Carteira
  ativos: T.Ativo
  aportes: T.Aporte
  dividendos: T.Dividendo
  meses: T.Mes
  definicoes: T.Definicao
  exercicios: T.ExercicioProprio
  planos: T.Plano
  treinos: T.Treino
  cardio: T.Cardio
  medidas: T.Medida
  viagens: T.Viagem
  itensViagem: T.ItemViagem
  fotos: T.Foto
  datas: T.Data
  fixas: T.Fixa
  sonhos: T.Sonho
  livros: T.Livro
}
export type NomeTabela = keyof Tabelas

const ESQUEMA: Record<NomeTabela, string> = {
  tarefas: 'id, prazo',
  blocos: 'id, data',
  diario: 'id, data, chave',
  habitos: 'id',
  objetivos: 'id',
  marcos: 'id',
  semanas: 'id, inicio',
  textos: 'id',
  movimentos: 'id, data, viagemId',
  carteiras: 'id',
  ativos: 'id, carteiraId',
  aportes: 'id, ativoId, data',
  dividendos: 'id, ativoId, data',
  meses: 'id, mes',
  definicoes: 'id',
  exercicios: 'id',
  planos: 'id',
  treinos: 'id, inicio',
  cardio: 'id, data',
  medidas: 'id, data',
  viagens: 'id, inicio',
  itensViagem: 'id, viagemId',
  fotos: 'id, viagemId',
  datas: 'id',
  fixas: 'id',
  sonhos: 'id',
  livros: 'id',
}
export const NOMES_TABELAS = Object.keys(ESQUEMA) as NomeTabela[]

export const db = new Dexie('vida') as Dexie & {
  [N in NomeTabela]: EntityTable<Tabelas[N], 'id'>
}
db.version(3).stores(ESQUEMA)

/** Registos por apagar de uma tabela. */
export async function vivos<N extends NomeTabela>(tabela: N): Promise<Tabelas[N][]> {
  const todos = (await db.table(tabela).toArray()) as Tabelas[N][]
  return todos.filter((r) => !r.deletedAt)
}

/** Hora da alteração, sempre posterior à versão anterior mesmo que o relógio recue. */
export function novaHora(anterior?: string): string {
  const agora = Date.now()
  const antes = anterior ? Date.parse(anterior) : 0
  return new Date(Math.max(agora, antes + 1)).toISOString()
}

type Dados<N extends NomeTabela> = Omit<Tabelas[N], keyof T.Registo>

/** Cria um registo. Com `chave`, o id é sempre o mesmo para a mesma chave. */
export async function criar<N extends NomeTabela>(tabela: N, dados: Dados<N>, chave?: string): Promise<string> {
  const id = chave ? uuidDe(`${tabela}:${chave}`) : crypto.randomUUID()
  await db.transaction('rw', db.table(tabela), async () => {
    const anterior = chave ? await db.table(tabela).get(id) : undefined
    await db.table(tabela).put({ ...dados, id, updatedAt: novaHora(anterior?.updatedAt), deletedAt: null })
  })
  return id
}

/** Com uma função, as mudanças partem do que está gravado: duas seguidas não se anulam. */
export async function alterar<N extends NomeTabela>(
  tabela: N, id: string, mudancas: Partial<Dados<N>> | ((atual: Tabelas[N]) => Partial<Dados<N>>),
): Promise<void> {
  await db.transaction('rw', db.table(tabela), async () => {
    const atual = await db.table(tabela).get(id)
    if (!atual) return
    const novo = typeof mudancas === 'function' ? mudancas(atual) : mudancas
    await db.table(tabela).put({ ...atual, ...novo, updatedAt: novaHora(atual.updatedAt) })
  })
}

/** Marca como apagado, para a eliminação chegar ao outro aparelho. */
export async function apagar(tabela: NomeTabela, id: string): Promise<void> {
  await db.transaction('rw', db.table(tabela), async () => {
    const atual = await db.table(tabela).get(id)
    if (!atual) return
    const hora = novaHora(atual.updatedAt)
    const semImagem = tabela === 'fotos' || tabela === 'sonhos' ? { imagem: '' } : {}
    await db.table(tabela).put({ ...atual, ...semImagem, updatedAt: hora, deletedAt: hora })
  })
}

/** Guarda um valor do diário (água, sono, hábito…) para um dia. */
export const guardarDiario = (data: string, chave: string, valor: { numero?: number; texto?: string; tarefaId?: string }) =>
  criar('diario', { data, chave, numero: valor.numero ?? 0, texto: valor.texto ?? '', tarefaId: valor.tarefaId }, `${data}|${chave}`)

export async function definicao<V>(chave: string, porDefeito: V): Promise<V> {
  const r = await db.definicoes.get(uuidDe(`definicoes:${chave}`))
  return r && !r.deletedAt ? (r.valor as V) : porDefeito
}
export const definir = (chave: string, valor: unknown) => criar('definicoes', { chave, valor }, chave)
