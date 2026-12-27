import { useState } from 'react'
import { dataCurta, diasDoMes, hoje, somarDias } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { eur } from '../base/numeros'
import type { Fixa } from '../base/tipos'
import { Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { categoriasDespesa, useCategorias } from './definicoes'
import { lancarFixas } from './recorrentes'

export function Fixas() {
  const cats = useCategorias()
  const fixas = [...useVivos('fixas')].sort((a, b) => a.desde.slice(8).localeCompare(b.desde.slice(8)))
  const [editar, setEditar] = useState<(Partial<Fixa> & Pick<Fixa, 'tipo'>) | null>(null)
  const lista = editar?.tipo === 'receita' ? cats.receita : categoriasDespesa(cats)
  const mesQueVem = somarDias(diasDoMes(hoje().slice(0, 7)).at(-1)!, 1)
  return (
    <Cartao titulo="Todos os meses" lado={<div className="acoes"><button className="bt mini" onClick={() => setEditar({ tipo: 'receita' })}>+ Receita</button><button className="bt mini" onClick={() => setEditar({ tipo: 'despesa' })}>+ Despesa</button></div>}>
      {fixas.length ? <ul className="lista">{fixas.map((f) => (
        <li key={f.id}><button className="toque" onClick={() => setEditar(f)}><strong>{f.descricao || f.categoria}</strong><span>dia {Number(f.desde.slice(8))} · desde {dataCurta(f.desde)}</span></button>
          <strong className={`numero ${f.tipo === 'receita' ? 'bom' : ''}`}>{f.tipo === 'receita' ? '+' : '−'}{eur(f.valor)}</strong></li>
      ))}</ul> : <Vazio desenho="moedas" texto="Rendas e subscrições que se repetem todos os meses ficam aqui." />}
      {editar && <Folha titulo={`${editar.id ? 'Editar' : 'Nova'} ${editar.tipo} mensal`} fechar={() => setEditar(null)}>
        <Formulario inicial={{ desde: mesQueVem, categoria: lista[0], descricao: '', ...editar }} campos={[
          { n: 'valor', r: 'Valor (€)', t: 'numero', obrig: true, meio: true }, { n: 'desde', r: 'Primeiro lançamento', t: 'data', obrig: true, meio: true },
          { n: 'categoria', r: 'Categoria', t: 'escolha', op: [...new Set([...(editar.categoria ? [editar.categoria] : []), ...lista])] },
          { n: 'descricao', r: 'Descrição' },
        ]} gravar={async (v) => {
          if ((v.valor as number) <= 0) throw new Error('O valor tem de ser maior do que zero.')
          const dados = { ...v, tipo: editar.tipo } as unknown as Fixa
          await (editar.id ? alterar('fixas', editar.id, dados) : criar('fixas', dados))
          await lancarFixas()
        }} apagar={editar.id ? () => apagar('fixas', editar.id!) : undefined} />
      </Folha>}
    </Cartao>
  )
}
