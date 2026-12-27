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
 * mais as posições fixadas nesse mês. No mês atual, sem posições fixadas, usa os
 * preços mais recentes.
 */
export function patrimonio(d: DadosFinancas, mes: string, mesAtual = hoje().slice(0, 7)): number | null {
  const m = d.meses.find((x) => x.mes === mes)
  if (!m) return null
  if (m.patrimonioManual !== null) return m.patrimonioManual
  if (m.conta === null) return null
  const posicoes = m.posicoes ?? (mes === mesAtual ? resumoAtivos(d, d.ativos).valor : null)
  return posicoes === null ? null : m.conta + posicoes
}

/** Junta os valores finais de cada ativo ao mês. Sem nenhum preenchido, mantém o total que já existia. */
export function comValores(valores: Record<string, number | null>, atual: Pick<Mes, 'posicoes' | 'valores'> | undefined): Pick<Mes, 'posicoes' | 'valores'> {
  const cheios = Object.entries(valores).filter((x): x is [string, number] => x[1] !== null)
  if (cheios.length) return { valores: Object.fromEntries(cheios), posicoes: Math.round(soma(cheios, ([, v]) => v) * 100) / 100 }
  if (!Object.keys(valores).length) return { posicoes: atual?.posicoes ?? 0 }
  return { posicoes: atual?.valores ? null : atual?.posicoes ?? null }
}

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
