import { useMemo } from 'react'
import { trimestreDe } from '../base/datas'
import { patrimonio, resumoAtivos, ultimoPatrimonio } from '../financas/calculo'
import { useFinancas } from '../financas/useFinancas'
import { diaTreino, terminados } from '../saude/calculo'
import { useVivos } from '../ui/ui'
import type { Fontes } from './regras'

/** Liga os objetivos aos dados: património, investimentos, treinos e medidas. */
export function useFontes(): Fontes {
  const financas = useFinancas()
  const treinos = useVivos('treinos')
  const cardio = useVivos('cardio')
  const medidas = useVivos('medidas')
  const livros = useVivos('livros')
  return useMemo(() => {
    const noPeriodo = (data: string, ano: number, trimestre: number) =>
      data.startsWith(String(ano)) && (!trimestre || trimestreDe(data) === trimestre)
    const recentes = [...medidas].sort((a, b) => b.data.localeCompare(a.data))
    return { atual: (fonte, ano, trimestre) => {
      switch (fonte) {
        case 'patrimonio': return ultimoPatrimonio(financas)?.valor ?? null
        case 'investido': return resumoAtivos(financas, financas.ativos).valor
        case 'treinos': return terminados(treinos).filter((t) => noPeriodo(diaTreino(t), ano, trimestre)).length
        case 'cardio': return cardio.filter((c) => noPeriodo(c.data, ano, trimestre)).length
        case 'livros': return livros.filter((l) => l.estado === 'Lido' && noPeriodo(l.fim, ano, trimestre)).length
        default: return recentes.find((m) => m[fonte] !== null)?.[fonte] ?? null
      }
    }, final: (fonte, ano) => {
      switch (fonte) {
        case 'patrimonio': return patrimonio(financas, `${ano}-12`)
        case 'investido': return financas.meses.find((m) => m.mes === `${ano}-12`)?.posicoes ?? null
        case 'treinos': case 'cardio': case 'livros': return null
        default: return recentes.find((m) => m.data <= `${ano}-12-31` && m[fonte] !== null)?.[fonte] ?? null
      }
    } }
  }, [financas, treinos, cardio, medidas, livros])
}
