import { hoje, mesesDoAno } from '../base/datas'
import { soma } from '../base/numeros'
import type { Aporte, Ativo, Carteira, Dividendo, Mes, Movimento } from '../base/tipos'

export interface DadosFinancas {
  movimentos: Movimento[]
  carteiras: Carteira[]
  ativos: Ativo[]
  aportes: Aporte[]
  dividendos: Dividendo[]
  meses: Mes[]
}
export interface TotaisMes {
  receitas: number
  dividendos: number
  fixas: number
  variaveis: number
  despesas: number
  investido: number
  /** Receitas − despesas. */
  poupanca: number
  /** Receitas − despesas − investido. */
  liquido: number
  /** Percentagem das receitas que não foi gasta. */
  taxa: number | null
}
export interface ResumoAtivo {
  unidades: number
  investido: number
  valor: number
  ganho: number
  rent: number | null
  dividendos: number
}

const idsCashback = (d: DadosFinancas) => {
  const c = new Set(d.carteiras.filter((x) => x.cashback).map((x) => x.id))
  return new Set(d.ativos.filter((a) => c.has(a.carteiraId)).map((a) => a.id))
}

/** Aportes feitos nas carteiras. O cashback não conta: não é dinheiro alocado. */
export function aportesDe(d: DadosFinancas, periodo: string): Aporte[] {
  const fora = idsCashback(d)
  return d.aportes.filter((a) => a.data.startsWith(periodo) && !fora.has(a.ativoId))
}

/** Totais de um período: "2027" para o ano ou "2027-01" para o mês. */
export function totais(d: DadosFinancas, periodo: string): TotaisMes {
  const movs = d.movimentos.filter((m) => m.data.startsWith(periodo))
  const dividendos = soma(d.dividendos.filter((x) => x.data.startsWith(periodo)), (x) => x.valor)
  const receitas = soma(movs.filter((m) => m.tipo === 'receita'), (m) => m.valor) + dividendos
  const fixas = soma(movs.filter((m) => m.tipo === 'despesa' && m.natureza === 'fixa'), (m) => m.valor)
  const variaveis = soma(movs.filter((m) => m.tipo === 'despesa' && m.natureza !== 'fixa'), (m) => m.valor)
  const investido = soma(aportesDe(d, periodo), (a) => a.valor)
  const despesas = fixas + variaveis
  const poupanca = receitas - despesas
  return {
    receitas, dividendos, fixas, variaveis, despesas, investido, poupanca,
    liquido: poupanca - investido, taxa: receitas > 0 ? (poupanca / receitas) * 100 : null,
  }
}

export function porCategoria(movs: Movimento[]): { nome: string; valor: number }[] {
  const m = new Map<string, number>()
  for (const x of movs) {
    const k = x.categoria || 'Sem indicação'
    m.set(k, (m.get(k) ?? 0) + x.valor)
  }
  return [...m].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
}

export function resumoAtivo(d: DadosFinancas, a: Ativo): ResumoAtivo {
  const ap = d.aportes.filter((x) => x.ativoId === a.id)
  const unidades = soma(ap, (x) => x.unidades)
  const investido = soma(ap, (x) => x.valor)
  const valor = unidades * a.preco
  return {
    unidades, investido, valor, ganho: valor - investido,
    rent: investido > 0 ? ((valor - investido) / investido) * 100 : null,
    dividendos: soma(d.dividendos.filter((x) => x.ativoId === a.id), (x) => x.valor),
  }
}

export function resumoAtivos(d: DadosFinancas, ativos: Ativo[]): ResumoAtivo {
  const rs = ativos.map((a) => resumoAtivo(d, a))
  const investido = soma(rs, (r) => r.investido)
  const valor = soma(rs, (r) => r.valor)
  return {
    unidades: 0, investido, valor, ganho: valor - investido,
    rent: investido > 0 ? ((valor - investido) / investido) * 100 : null,
    dividendos: soma(rs, (r) => r.dividendos),
  }
}

/**
 * Património no fim de um mês. Um valor escrito à mão ganha; senão é a conta bancária
 * mais as posições fixadas nesse mês. No mês atual, os ativos por guardar usam os
 * preços mais recentes.
 */
export function patrimonio(d: DadosFinancas, mes: string, mesAtual = hoje().slice(0, 7)): number | null {
  const m = d.meses.find((x) => x.mes === mes)
  if (!m) return null
  if (m.patrimonioManual !== null) return m.patrimonioManual
  if (m.conta === null) return null
  const aberto = mes === mesAtual && (m.valores || m.posicoes === null)
  const posicoes = aberto ? comValores(d, {}, { posicoes: null, valores: m.valores }, true).posicoes : m.posicoes
  return posicoes === null ? null : m.conta + posicoes
}

/**
 * Junta valores acabados de guardar aos que o mês já tinha; null solta um valor. Os guardados não mudam
 * mais, e os ativos por guardar entram no total pelo preço de agora, se o mês ainda for recente.
 */
export function comValores(d: DadosFinancas, novos: Record<string, number | null>, atual: Pick<Mes, 'posicoes' | 'valores'> | undefined, recente: boolean): Pick<Mes, 'posicoes' | 'valores'> {
  // Sem valores novos não se mexe num total antigo.
  if (!Object.keys(novos).length && atual && atual.posicoes !== null && (!atual.valores || !recente)) return { posicoes: atual.posicoes, ...(atual.valores && { valores: atual.valores }) }
  const valores = Object.fromEntries(Object.entries({ ...atual?.valores, ...novos }).filter((x): x is [string, number] => x[1] !== null))
  if (!recente && d.ativos.length && !Object.keys(valores).length) return { valores, posicoes: null }
  return { valores, posicoes: Math.round((soma(Object.values(valores), (v) => v) + (recente ? porGuardar(d, valores) : 0)) * 100) / 100 }
}
const porGuardar = (d: DadosFinancas, valores: Record<string, number>) => soma(d.ativos.filter((a) => !(a.id in valores)), (a) => resumoAtivo(d, a).valor)

export function ultimoPatrimonio(d: DadosFinancas): { mes: string; valor: number } | null {
  for (const mes of d.meses.map((m) => m.mes).sort().reverse()) {
    const valor = patrimonio(d, mes)
    if (valor !== null) return { mes, valor }
  }
  return null
}

/** Anos disponíveis: os que têm dados, mais 2027 e o ano em curso. */
export function anos(d: DadosFinancas): number[] {
  const s = new Set([2027, Number(hoje().slice(0, 4))])
  for (const x of [...d.movimentos, ...d.aportes]) if (x.data) s.add(Number(x.data.slice(0, 4)))
  for (const m of d.meses) s.add(Number(m.mes.slice(0, 4)))
  return [...s].sort()
}

/** Média mensal investida nos meses do ano que já têm aportes. */
export function ritmoInvestimento(d: DadosFinancas, ano: number): number {
  const v = mesesDoAno(ano).map((m) => soma(aportesDe(d, m), (a) => a.valor)).filter((x) => x > 0)
  return v.length ? soma(v, (x) => x) / v.length : 0
}

/** Capital mês a mês, com reforço fixo e juro composto. */
export function projetar(atual: number, reforco: number, rentAnual: number, meses: number): number[] {
  const t = rentAnual / 100 / 12
  const s = [atual]
  for (let i = 0; i < meses; i++) s.push(s.at(-1)! * (1 + t) + reforco)
  return s
}
