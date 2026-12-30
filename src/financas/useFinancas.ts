import { useMemo } from 'react'
import { useDefinicao } from '../base/metas'
import { useVivos } from '../ui/ui'
import type { DadosFinancas } from './calculo'
import { comCotacoes, COTACOES, type Cotacoes } from './cotacoes'

const NENHUMA: Cotacoes = {}

export function useFinancas(): DadosFinancas {
  const movimentos = useVivos('movimentos')
  const carteiras = useVivos('carteiras')
  const guardados = useVivos('ativos')
  const cotacoes = useDefinicao(COTACOES, NENHUMA)
  const ativos = useMemo(() => comCotacoes(guardados, cotacoes), [guardados, cotacoes])
  const aportes = useVivos('aportes')
  const dividendos = useVivos('dividendos')
  const meses = useVivos('meses')
  return useMemo(() => ({ movimentos, carteiras, ativos, aportes, dividendos, meses }), [movimentos, carteiras, ativos, aportes, dividendos, meses])
}
