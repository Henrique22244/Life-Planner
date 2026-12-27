import { alterar, db, definir, novaHora, type NomeTabela } from '../base/db'
import type { Registo } from '../base/tipos'
import { uuidDe } from '../base/uuid'

export interface Objetivos {
  taxaPoupanca: number
  objetivoAnual: number
  objetivoFinal: number
  idade: number
  idadeReforma: number
  rentabilidade: number
  taxaReforma: number
}
export interface Categorias {
  receita: string[]
  fixa: string[]
  variavel: string[]
  origens: string[]
}

/* Formato do dados.json da app Finanças Pessoais (só os campos usados). */
interface MovAntigo { id: string; tipo?: string; categoria?: string; subcategoria?: string; descricao?: string; origem?: string; valor: number; data?: string }
interface MesAntigo { receitas?: MovAntigo[]; despesas?: MovAntigo[]; conta_bancaria?: number | null; patrimonio_total?: number | null; valor_final?: Record<string, number>; notas?: string }
interface AtivoAntigo {
  id: string; nome: string; ticker?: string; preco_atual?: number; preco_hora?: string; dividendos?: number
  aportes?: { id: string; data?: string; valor?: number; unidades?: number }[]
  dividendos_lista?: { id: string; data?: string; valor: number; nota?: string }[]
}
interface DadosAntigos {
  config: { categorias_receita?: string[]; categorias_fixa?: Record<string, unknown>; categorias_variavel?: Record<string, unknown>; origens?: string[] }
  objetivos?: Record<string, number>
  anos: Record<string, { meses: Record<string, MesAntigo> }>
  carteiras: { id: string; nome: string; tipo?: string; especial?: string; ativos?: AtivoAntigo[] }[]
}

/** Desde este mês o património antigo era conta bancária + posições; antes, era escrito à mão. */
const PATRIMONIO_CALCULADO_DESDE = '2026-08'

/**
 * Importa o dados.json da app antiga. Os ids calculam-se a partir dos antigos, por isso
 * repetir a importação só acrescenta o que falta e nunca toca no que já cá está.
 */
export async function importarFinancasAntigas(texto: string): Promise<number> {
  let d: DadosAntigos
  try { d = JSON.parse(texto) } catch { throw new Error('Este ficheiro não é um JSON válido.') }
  if (!d?.anos || !Array.isArray(d.carteiras)) throw new Error('Este ficheiro não é o dados.json da app Finanças Pessoais.')

  const hora = novaHora()
  const novos: [NomeTabela, Registo][] = []
  const juntar = (tabela: NomeTabela, chave: string, dados: object) => {
    const id = uuidDe(chave)
    novos.push([tabela, { ...dados, id, updatedAt: hora, deletedAt: null }])
    return id
  }

  for (const [ano, { meses }] of Object.entries(d.anos)) {
    for (const [n, m] of Object.entries(meses)) {
      const mes = `${ano}-${n.padStart(2, '0')}`
      for (const [tipo, lista] of [['receita', m.receitas], ['despesa', m.despesas]] as const) {
        for (const x of lista ?? []) {
          juntar('movimentos', `financas:${x.id}`, {
            tipo,
            natureza: tipo === 'receita' ? '' : x.tipo === 'fixa' ? 'fixa' : 'variavel',
            categoria: x.categoria || 'Outros',
            descricao: [x.subcategoria, x.descricao].filter(Boolean).join(' · '),
            origem: x.origem ?? '',
            valor: x.valor,
            // O mês onde o movimento estava guardado manda nos totais da app antiga.
            data: x.data?.startsWith(mes) ? x.data.slice(0, 10) : `${mes}-01`,
            viagemId: '',
          })
        }
      }
      const posicoes = Object.values(m.valor_final ?? {}).filter((v) => typeof v === 'number')
      const total = posicoes.length ? posicoes.reduce((a, b) => a + b, 0) : null
      if ((m.conta_bancaria ?? m.patrimonio_total ?? total) === null) continue
      const calculado = mes >= PATRIMONIO_CALCULADO_DESDE
      // A mesma chave que a app usa ao fechar um mês.
      juntar('meses', `meses:${mes}`, {
        mes,
        conta: m.conta_bancaria ?? null,
        posicoes: calculado ? total : null,
        patrimonioManual: m.patrimonio_total ?? null,
        notas: [m.notas, !calculado && total !== null && `Posições registadas: ${total.toFixed(2)} €`].filter(Boolean).join(' · '),
      })
    }
  }

  for (const c of d.carteiras) {
    const carteiraId = juntar('carteiras', `financas:c:${c.id}`, { nome: c.nome, tipo: c.tipo ?? '', cashback: c.especial === 'cashback' })
    for (const a of c.ativos ?? []) {
      const ativoId = juntar('ativos', `financas:a:${c.id}:${a.id}`, { carteiraId, nome: a.nome, ticker: a.ticker ?? '', preco: a.preco_atual ?? 0, precoEm: a.preco_hora ?? '' })
      for (const p of a.aportes ?? []) juntar('aportes', `financas:p:${a.id}:${p.id}`, { ativoId, data: p.data ?? '', valor: p.valor ?? 0, unidades: p.unidades ?? 0 })
      const div = [...(a.dividendos_lista ?? [])]
      if (a.dividendos) div.push({ id: 'sem-data', data: '', valor: a.dividendos, nota: 'Sem data na app antiga' })
      for (const v of div) juntar('dividendos', `financas:d:${a.id}:${v.id}`, { ativoId, data: v.data ?? '', valor: v.valor, nota: v.nota ?? '' })
    }
  }

  const o = d.objetivos ?? {}
  const primeiraVez = (await db.carteiras.count()) === 0
  let acrescentados = 0
  const tabelas = [...new Set(novos.map(([t]) => t))]
  await db.transaction('rw', [...tabelas, 'definicoes'].map((t) => db.table(t)), async () => {
    for (const t of tabelas) {
      const linhas = novos.filter(([x]) => x === t).map(([, r]) => r)
      const ja = new Set(await db.table(t).toCollection().primaryKeys())
      const faltam = linhas.filter((r) => !ja.has(r.id))
      await db.table(t).bulkAdd(faltam)
      acrescentados += faltam.length
    }
    if (primeiraVez) {
      await definir('financas.categorias', {
        receita: d.config.categorias_receita ?? [], fixa: Object.keys(d.config.categorias_fixa ?? {}),
        variavel: Object.keys(d.config.categorias_variavel ?? {}), origens: d.config.origens ?? [],
      } satisfies Categorias)
      await definir('financas.objetivos', {
        taxaPoupanca: o.taxa_poupanca_alvo_pct ?? 0, objetivoAnual: o.objetivo_anual_eur ?? 0, objetivoFinal: o.objetivo_final_eur ?? 0,
        idade: o.idade_atual ?? 0, idadeReforma: o.idade_reforma ?? 0, rentabilidade: o.rentabilidade_anual_pct ?? 0, taxaReforma: o.taxa_reforma_pct ?? 0,
      } satisfies Objetivos)
    }
  })
  return acrescentados
}

/** Atualiza os preços a partir do cotacoes.json gerado no PC. */
export async function importarCotacoes(texto: string): Promise<{ atualizados: number; semPreco: string[] }> {
  let f: { precos?: Record<string, { preco: number; hora?: string }>; ultimo_sucesso?: string }
  try { f = JSON.parse(texto) } catch { throw new Error('Este ficheiro não é um JSON válido.') }
  if (!f?.precos) throw new Error('Este ficheiro não é o cotacoes.json da app Finanças Pessoais.')
  const semPreco: string[] = []
  let atualizados = 0
  for (const a of await db.ativos.toArray()) {
    if (a.deletedAt || !a.ticker) continue
    const c = f.precos[a.ticker]
    if (!c || !(c.preco > 0)) { semPreco.push(a.nome); continue }
    await alterar('ativos', a.id, { preco: c.preco, precoEm: c.hora ?? f.ultimo_sucesso ?? '' })
    atualizados++
  }
  return { atualizados, semPreco }
}
