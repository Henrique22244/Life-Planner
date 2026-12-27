import { useMemo } from 'react'
import { useVivos } from '../ui/ui'
import type { DadosFinancas } from './calculo'

export function useFinancas(): DadosFinancas {
  const movimentos = useVivos('movimentos')
  const carteiras = useVivos('carteiras')
  const ativos = useVivos('ativos')
  const aportes = useVivos('aportes')
  const dividendos = useVivos('dividendos')
  const meses = useVivos('meses')
  return useMemo(() => ({ movimentos, carteiras, ativos, aportes, dividendos, meses }), [movimentos, carteiras, ativos, aportes, dividendos, meses])
}
