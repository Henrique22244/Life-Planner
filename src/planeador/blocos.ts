import { diasDaSemana, diasEntre, somarDias } from '../base/datas'
import { alterar, apagar, criar, db } from '../base/db'
import type { Bloco } from '../base/tipos'
import { uuidDe } from '../base/uuid'
import { avancar } from './repetir'

export type RepeteBloco = '' | 'dia' | 'uteis' | 'semana'
export const REPETICOES_BLOCO: [RepeteBloco, string][] = [['', 'Não se repete'], ['dia', 'Todos os dias'], ['uteis', 'Dias úteis'], ['semana', 'Todas as semanas']]

type Dados = Pick<Bloco, 'data' | 'inicio' | 'fim' | 'titulo' | 'tipo'>

/** As datas a seguir a `data`, até `ate` inclusive. */
export function datasDaSerie(data: string, repete: Exclude<RepeteBloco, ''>, ate: string): string[] {
  const datas: string[] = []
  for (let d = avancar(data, repete, 0); d <= ate; d = avancar(d, repete, 0)) datas.push(d)
  return datas
}

/** Grava um bloco. Com `repete`, cria logo os seguintes, até `ate`, na mesma série. */
export async function gravarBloco(id: string | undefined, dados: Dados, repete: RepeteBloco, ate: string) {
  if (repete && (!ate || ate <= dados.data)) throw new Error('Em «Repetir até», escolhe um dia depois deste.')
  if (repete && diasEntre(dados.data, ate) > 366) throw new Error('Um bloco repete-se no máximo durante um ano.')
  const serie = repete ? crypto.randomUUID() : undefined
  await db.transaction('rw', db.blocos, async () => {
    if (id) await alterar('blocos', id, serie ? { ...dados, serie } : dados)
    else await criar('blocos', { ...dados, serie })
    if (repete) for (const data of datasDaSerie(dados.data, repete, ate)) await criar('blocos', { ...dados, data, serie })
  })
}

/** Este bloco e os que vêm depois na mesma série. */
const seguintes = async (b: Bloco) => (await db.blocos.where('data').aboveOrEqual(b.data).toArray()).filter((x) => x.serie === b.serie && !x.deletedAt)

/** Se mudar de dia, os outros deslocam-se o mesmo número de dias. */
export async function alterarSeguintes(bloco: Bloco, dados: Dados) {
  const dif = diasEntre(bloco.data, dados.data)
  await db.transaction('rw', db.blocos, async () => {
    for (const b of await seguintes(bloco)) await alterar('blocos', b.id, { ...dados, data: somarDias(b.data, dif) })
  })
}

export async function apagarSeguintes(bloco: Bloco) {
  await db.transaction('rw', db.blocos, async () => {
    for (const b of await seguintes(bloco)) await apagar('blocos', b.id)
  })
}

/** Copia os blocos da semana anterior para a semana de `data`, sem duplicar. Devolve quantos criou. */
export function copiarSemanaAnterior(data: string): Promise<number> {
  const dias = diasDaSemana(data)
  return db.transaction('rw', db.blocos, async () => {
    const duas = await db.blocos.where('data').between(somarDias(dias[0]!, -7), dias[6]!, true, true).toArray()
    const desta = duas.filter((b) => b.data >= dias[0]!)
    const chave = (b: Dados) => [b.data, b.inicio, b.fim, b.titulo].join('|')
    const ha = new Set(desta.filter((b) => !b.deletedAt).map(chave))
    // Uma série que já chega a esta semana trata de si, mesmo que se tenha apagado algum dia.
    const series = new Set(desta.map((b) => b.serie).filter(Boolean))
    let n = 0
    for (const b of duas) {
      if (b.deletedAt || b.data >= dias[0]! || series.has(b.serie)) continue
      const novo: Dados = { data: somarDias(b.data, 7), inicio: b.inicio, fim: b.fim, titulo: b.titulo, tipo: b.tipo }
      const id = uuidDe(`blocos:copia:${b.id}:${novo.data}`)
      const antes = await db.blocos.get(id)
      if (ha.has(chave(novo)) || (antes && !antes.deletedAt)) continue
      ha.add(chave(novo))
      await criar('blocos', novo, `copia:${b.id}:${novo.data}`)
      n++
    }
    return n
  })
}
