import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { dataCompleta, faltam, hoje } from '../base/datas'
import { db } from '../base/db'
import type { Viagem } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, ir, useVivos, Vazio } from '../ui/ui'
import { EditarViagem } from './EditarViagem'
import { Mapa } from './Mapa'
import { foiVisitada, paisesVisitados } from './regras'
import { VerViagem } from './VerViagem'

function CartaoViagem({ v }: { v: Viagem }) {
  const capa = useLiveQuery(() => db.fotos.where('viagemId').equals(v.id).filter((f) => !f.deletedAt).first(), [v.id])
  return (
    <a className="cartao cartao-viagem" href={`#/viagens/${v.id}`}>
      {capa && <img className="capa" src={capa.imagem} alt="" />}
      <div className="texto"><h2>{v.nome}</h2><p className="nota">{v.cidades.map((c) => c.nome).join(', ')}</p><p className="nota fraco">{v.inicio ? dataCompleta(v.inicio) : 'Sem data'}{v.inicio >= hoje() && `, ${faltam(v.inicio)}`}</p></div>
    </a>
  )
}

export function Viagens({ id }: { id?: string }) {
  const viagens = useVivos('viagens')
  const [nova, setNova] = useState<Partial<Viagem> | null>(null)
  const d = hoje()
  const aberta = viagens.find((v) => v.id === id)
  if (aberta) return <VerViagem key={aberta.id} viagem={aberta} />
  const feitas = viagens.filter((v) => foiVisitada(v, d)).sort((a, b) => b.inicio.localeCompare(a.inicio))
  const futuras = viagens.filter((v) => !foiVisitada(v, d)).sort((a, b) => (a.inicio || '9999').localeCompare(b.inicio || '9999'))
  const paises = paisesVisitados(viagens, d)
  const cidades = new Set(feitas.flatMap((v) => v.cidades.map((c) => `${c.nome}|${c.pais}`)))
  return (
    <>
      <Cabeca titulo="Viagens" sub={`${paises.size} ${paises.size === 1 ? 'país' : 'países'} e ${cidades.size} ${cidades.size === 1 ? 'cidade' : 'cidades'}`}>
        <button className="bt" onClick={() => setNova({ visitada: true })}>Já visitei</button><button className="bt ouro" onClick={() => setNova({})}><Icone nome="mais" />Viagem</button>
      </Cabeca>
      <div className="grelha g21" style={{ marginBottom: 24 }}>
      <div>
      <Mapa visitados={paises} abrir={(v) => ir(`viagens/${v}`)} marcadores={viagens.flatMap((v) => v.cidades.map((c) => ({ ...c, visitada: foiVisitada(v, d), viagemId: v.id })))} />
      <div className="legenda" ><span><i style={{ background: 'var(--viagens)' }} />País visitado</span><span><i style={{ background: 'var(--ouro)', borderRadius: '50%' }} />Cidade visitada</span><span><i style={{ border: '2px solid var(--ouro)', borderRadius: '50%' }} />Por visitar</span></div>
      </div>
      <div className="pilha"><h2 style={{ fontSize: 'var(--t4)' }}>Próximas</h2>
      {futuras.length ? futuras.map((v) => <CartaoViagem key={v.id} v={v} />) : <Cartao><Vazio desenho="mala" texto="Para onde a seguir? Junta a próxima viagem." /></Cartao>}</div>
      </div>
      <h2 style={{ margin: '0 0 12px', fontSize: 'var(--t4)' }}>Já visitei</h2>
      {feitas.length ? <div className="grelha g3">{feitas.map((v) => <CartaoViagem key={v.id} v={v} />)}</div> : <Cartao><Vazio desenho="mala" texto="Junta as viagens que já fizeste para pintar o mapa." /></Cartao>}
      {nova && <EditarViagem viagem={nova} fechar={() => setNova(null)} />}
    </>
  )
}
