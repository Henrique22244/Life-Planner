import { db, NOMES_TABELAS, type NomeTabela } from './db'
import type { Foto, Registo } from './tipos'

export const VERSAO_FICHEIRO = 2

export interface Ficheiro {
  app: 'vida'
  versao: number
  exportadoEm: string
  comFotos: boolean
  tabelas: Partial<Record<NomeTabela, Registo[]>>
}
export interface Resultado {
  criados: number
  alterados: number
  apagados: number
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ehData = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const ehRegisto = (r: unknown): r is Registo => {
  const x = r as Registo | null
  return !!x && typeof x === 'object' && UUID.test(x.id) && ehData(x.updatedAt)
    && (x.deletedAt === null || ehData(x.deletedAt))
}

const ordenado = (r: Registo) => JSON.stringify(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)))

/** O registo que chega substitui o que cá está? Ganha o `updatedAt` mais recente. */
export function vence(chega: Registo, atual: Registo): boolean {
  const a = Date.parse(chega.updatedAt)
  const b = Date.parse(atual.updatedAt)
  if (a !== b) return a > b
  // Empate exato: regra fixa sobre o conteúdo, para os dois aparelhos escolherem o mesmo.
  return ordenado(chega) > ordenado(atual)
}

export async function exportar(comFotos: boolean): Promise<string> {
  const tabelas: Ficheiro['tabelas'] = {}
  await db.transaction('r', NOMES_TABELAS.map((t) => db.table(t)), async () => {
    for (const nome of NOMES_TABELAS) tabelas[nome] = await db.table(nome).toArray()
  })
  if (!comFotos) for (const t of ['fotos', 'sonhos'] as const) tabelas[t] = (tabelas[t] as Foto[]).filter((f) => f.deletedAt)
  const ficheiro: Ficheiro = {
    app: 'vida', versao: VERSAO_FICHEIRO, exportadoEm: new Date().toISOString(), comFotos, tabelas,
  }
  return JSON.stringify(ficheiro)
}

export function lerFicheiro(texto: string): Ficheiro {
  let f: Ficheiro
  try {
    f = JSON.parse(texto)
  } catch {
    throw new Error('Este ficheiro não é um JSON válido.')
  }
  if (f?.app !== 'vida' || typeof f.versao !== 'number' || !f.tabelas) {
    throw new Error('Este ficheiro não é uma exportação desta app.')
  }
  if (f.versao > VERSAO_FICHEIRO) {
    throw new Error('O ficheiro vem de uma versão mais recente. Atualiza a app primeiro.')
  }
  for (const nome of NOMES_TABELAS) {
    const linhas = f.tabelas[nome] ?? []
    if (!Array.isArray(linhas) || !linhas.every(ehRegisto)) {
      throw new Error(`O ficheiro está danificado: a tabela "${nome}" não é válida.`)
    }
  }
  return f
}

/** Junta um ficheiro aos dados. Com `soContar`, devolve o que mudaria sem gravar. */
export async function aplicar(f: Ficheiro, soContar = false): Promise<Resultado> {
  const r: Resultado = { criados: 0, alterados: 0, apagados: 0 }
  // Uma única transação: se algo falhar a meio, nada fica gravado.
  await db.transaction('rw', NOMES_TABELAS.map((t) => db.table(t)), async () => {
    for (const nome of NOMES_TABELAS) {
      const chegam = f.tabelas[nome] ?? []
      const atuais: (Registo | undefined)[] = await db.table(nome).bulkGet(chegam.map((x) => x.id))
      const gravar = chegam.filter((x, i) => !atuais[i] || vence(x, atuais[i]!))
      const porId = new Map(atuais.filter((x) => !!x).map((x) => [x!.id, x!]))
      for (const x of gravar) {
        const antes = porId.get(x.id)
        if (x.deletedAt) { if (antes && !antes.deletedAt) r.apagados++ }
        else if (!antes || antes.deletedAt) r.criados++
        else r.alterados++
      }
      if (!soContar) await db.table(nome).bulkPut(gravar)
    }
  })
  return r
}
