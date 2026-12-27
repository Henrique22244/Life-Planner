import { useDefinicao } from '../base/metas'
import type { Categorias, Objetivos } from './importar'

const CATEGORIAS_BASE: Categorias = {
  receita: ['Salário', 'Outros'],
  fixa: ['Casa', 'Telefone', 'Seguros', 'Subscrições', 'Outros'],
  variavel: ['Supermercado', 'Restaurantes', 'Transportes', 'Lazer', 'Viagens', 'Saúde', 'Outros'],
  origens: [],
}
export const OBJETIVOS_BASE: Objetivos = { taxaPoupanca: 0, objetivoAnual: 0, objetivoFinal: 0, idade: 0, idadeReforma: 0, rentabilidade: 5, taxaReforma: 4 }
/** Qualquer categoria de despesa pode ser fixa ou variável: decide-se em cada registo. */
export const categoriasDespesa = (c: Categorias) => [...new Set([...c.variavel, ...c.fixa])]
export const useCategorias = () => useDefinicao('financas.categorias', CATEGORIAS_BASE)
export const useObjetivosFinancas = () => useDefinicao('financas.objetivos', OBJETIVOS_BASE)
