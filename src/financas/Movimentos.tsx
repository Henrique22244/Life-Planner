import { useState } from 'react'
import { dataCurta, hoje } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { eur, lerNumero } from '../base/numeros'
import type { Movimento } from '../base/tipos'
import { avisar, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { categoriasDespesa, useCategorias } from './definicoes'

/** Despesa em dois passos: valor e categoria. */
export function DespesaRapida({ fechar, viagemId = '' }: { fechar: () => void; viagemId?: string }) {
  const cats = useCategorias()
  const [natureza, setNatureza] = useState<'variavel' | 'fixa'>('variavel')
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState('')
  async function gravar(categoria: string) {
    const v = lerNumero(valor)
    if (!v || v <= 0) return setErro('Escreve primeiro o valor.')
    await criar('movimentos', { tipo: 'despesa', natureza, categoria, descricao: '', origem: '', valor: v, data: hoje(), viagemId })
    avisar(`${eur(v)} em ${categoria}, ${natureza === 'fixa' ? 'fixa' : 'variável'}`)
    fechar()
  }
  return (
    <Folha titulo="Nova despesa" fechar={fechar}>
      <div className="form">
        <label className="campo"><span>Valor (€)</span><input autoFocus inputMode="decimal" autoComplete="off" value={valor} placeholder="0,00" onChange={(e) => { setValor(e.target.value); setErro('') }} style={{ fontSize: 'var(--t6)', fontWeight: 600 }} /></label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="fichas" role="group" aria-label="Fixa ou variável">{([['variavel', 'Variável'], ['fixa', 'Fixa']] as const).map(([v, n]) => <button key={v} aria-pressed={natureza === v} onClick={() => setNatureza(v)}>{n}</button>)}</div>
        <span className="nota">Categoria</span>
        <div className="fichas">{categoriasDespesa(cats).map((c) => <button key={c} onClick={() => gravar(c)}>{c}</button>)}</div>
      </div>
    </Folha>
  )
}

export function EditarMovimento({ mov, fechar }: { mov: Partial<Movimento> & Pick<Movimento, 'tipo'>; fechar: () => void }) {
  const cats = useCategorias()
  const viagens = [...useVivos('viagens')].sort((a, b) => b.inicio.localeCompare(a.inicio))
  const receita = mov.tipo === 'receita'
  const lista = receita ? cats.receita : categoriasDespesa(cats)
  const op = [...new Set([...(mov.categoria ? [mov.categoria] : []), ...lista])]
  const id = mov.id
  return (
    <Folha titulo={`${id ? 'Editar' : 'Nova'} ${mov.tipo}`} fechar={fechar}>
      <Formulario inicial={{ data: hoje(), natureza: 'variavel', categoria: receita ? cats.receita[0] : categoriasDespesa(cats)[0], ...mov }} campos={[
        { n: 'valor', r: 'Valor (€)', t: 'numero', obrig: true, meio: true }, { n: 'data', r: 'Dia', t: 'data', obrig: true, meio: true },
        { n: 'categoria', r: 'Categoria', t: 'escolha', op, meio: !receita },
        ...(receita ? [] : [{ n: 'natureza', r: 'Tipo', t: 'escolha' as const, op: [['variavel', 'Variável'], ['fixa', 'Fixa']] as const, meio: true }]),
        { n: 'descricao', r: 'Descrição' },
        ...(receita || !viagens.length ? [] : [{ n: 'viagemId', r: 'Viagem', t: 'escolha' as const, op: [['', 'Nenhuma'], ...viagens.map((v) => [v.id, v.nome] as const)] as const }]),
      ]} gravar={(v) => {
        if ((v.valor as number) <= 0) throw new Error('O valor tem de ser maior do que zero.')
        const dados = { viagemId: '', ...v, tipo: mov.tipo, natureza: receita ? '' : v.natureza } as unknown as Movimento
        return id ? alterar('movimentos', id, dados) : criar('movimentos', dados)
      }} apagar={id ? () => apagar('movimentos', id) : undefined} />
    </Folha>
  )
}

export function ListaMovimentos({ movs, vazio }: { movs: Movimento[]; vazio: string }) {
  const [editar, setEditar] = useState<Movimento | null>(null)
  if (!movs.length) return <Vazio desenho="moedas" texto={vazio} />
  return (
    <>
      <ul className="lista">{[...movs].sort((a, b) => b.data.localeCompare(a.data)).map((m) => (
        <li key={m.id}><button className="toque" onClick={() => setEditar(m)}><strong>{m.categoria}</strong><span>{[dataCurta(m.data), m.tipo === 'despesa' && (m.natureza === 'fixa' ? 'Fixa' : 'Variável'), m.descricao].filter(Boolean).join(' · ')}</span></button>
          <strong className={`numero ${m.tipo === 'receita' ? 'bom' : ''}`}>{m.tipo === 'receita' ? '+' : '−'}{eur(m.valor)}</strong></li>
      ))}</ul>
      {editar && <EditarMovimento mov={editar} fechar={() => setEditar(null)} />}
    </>
  )
}
