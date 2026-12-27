import { useState } from 'react'
import { dataCompleta, faltam, hoje } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import type { Data } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cartao, Folha, Formulario, ir, useVivos, Vazio } from '../ui/ui'
import { proximasDatas, type Chegada } from './dia'

export function DatasAChegar() {
  const datas = useVivos('datas')
  const lista = proximasDatas(hoje(), datas, useVivos('marcos'), useVivos('viagens')).slice(0, 6)
  const [editar, setEditar] = useState<Partial<Data> | null>(null)
  const abrir = (x: Chegada) => (x.origem === 'data' ? setEditar(datas.find((d) => d.id === x.id)!) : ir(x.origem === 'marco' ? 'planeador/objetivos' : `viagens/${x.id}`))
  return (
    <Cartao titulo="A chegar" icone="alvo" area="planeador" lado={<button className="bt mini" onClick={() => setEditar({})}><Icone nome="mais" tamanho={16} />Data</button>}>
      {lista.length ? <ul className="lista">{lista.map((x) => (
        <li key={x.id}><button className="toque" onClick={() => abrir(x)}><strong>{x.titulo}</strong><span>{dataCompleta(x.dia)}{x.origem !== 'data' && ` · ${x.origem}`}</span></button><span className="etiqueta">{faltam(x.dia)}</span></li>
      ))}</ul> : <Vazio desenho="rebento" texto="Junta aniversários e outras datas para não te escaparem." />}
      {editar && <Folha titulo={editar.id ? 'Editar data' : 'Nova data'} fechar={() => setEditar(null)}>
        <Formulario inicial={{ titulo: '', data: '', anual: false, ...editar }} campos={[{ n: 'titulo', r: 'O quê', obrig: true }, { n: 'data', r: 'Dia', t: 'data', obrig: true }, { n: 'anual', r: 'Repete todos os anos', t: 'sim' }]}
          gravar={(v) => (editar.id ? alterar('datas', editar.id, v as Partial<Data>) : criar('datas', v as unknown as Data))}
          apagar={editar.id ? () => apagar('datas', editar.id!) : undefined} />
      </Folha>}
    </Cartao>
  )
}
