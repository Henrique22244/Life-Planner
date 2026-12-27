import { useState } from 'react'
import { definir } from '../base/db'
import { eur } from '../base/numeros'
import type { Movimento } from '../base/tipos'
import { Barra, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { porCategoria } from './calculo'
import { categoriasDespesa, useCategorias } from './definicoes'

const PREFIXO = 'orcamento:'

/** Limite mensal por categoria. Cada limite é um registo, para não se anularem entre aparelhos. */
export function Orcamento({ despesas }: { despesas: Movimento[] }) {
  const cats = useCategorias()
  const limites = new Map(useVivos('definicoes').filter((d) => d.chave.startsWith(PREFIXO) && (d.valor as number) > 0).map((d) => [d.chave.slice(PREFIXO.length), d.valor as number]))
  const gasto = new Map(porCategoria(despesas).map((x) => [x.nome, x.valor]))
  const [editar, setEditar] = useState(false)
  const todas = [...new Set([...categoriasDespesa(cats), ...limites.keys()])]
  return (
    <Cartao titulo="Orçamento" lado={<button className="bt mini" onClick={() => setEditar(true)}>Definir</button>}>
      {limites.size ? <div className="barrash">{[...limites].map(([c, limite]) => {
        const g = gasto.get(c) ?? 0
        return <div key={c}><div className="topo"><span className="corta">{c}</span><span className={`numero ${g > limite ? 'mau' : ''}`}>{eur(g)} de {eur(limite, 0)}</span></div><Barra valor={g / limite} cor={g > limite ? 'var(--mau)' : undefined} />
          {g > limite && <p className="nota mau">Passaste {eur(g - limite)}.</p>}</div>
      })}</div> : <Vazio desenho="moedas" texto="Define um limite por categoria para veres quanto ainda podes gastar." />}
      {editar && <Folha titulo="Limite por mês (€)" fechar={() => setEditar(false)}>
        <Formulario inicial={Object.fromEntries(limites)} campos={todas.map((c) => ({ n: c, r: c, t: 'numero' as const, meio: true }))}
          gravar={async (v) => {
            for (const c of todas) if (((v[c] as number | null) ?? 0) !== (limites.get(c) ?? 0)) await definir(PREFIXO + c, v[c] ?? 0)
          }} />
      </Folha>}
    </Cartao>
  )
}
