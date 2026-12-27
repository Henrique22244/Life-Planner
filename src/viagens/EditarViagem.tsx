import { useEffect, useRef, useState } from 'react'
import { alterar, apagar, criar, db } from '../base/db'
import type { Cidade, Viagem } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Folha, Formulario, ir } from '../ui/ui'
import { Mapa, useMundo } from './Mapa'
import { projetar } from './projecao'

type Linha = [nomePT: string, original: string, a2: string, lat: number, lng: number]
const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Cidades de uma viagem: pesquisa na lista ou, se não estiver lá, toque no mapa. */
function EscolherCidades({ cidades, mudar }: { cidades: Cidade[]; mudar: (c: Cidade[]) => void }) {
  const [lista, setLista] = useState<Linha[]>([])
  const [texto, setTexto] = useState('')
  const [mapa, setMapa] = useState(false)
  const [ponto, setPonto] = useState<Cidade | null>(null)
  const nomePonto = useRef<HTMLInputElement>(null)
  const paises = new Map(useMundo()?.map((p) => [p.a2, p.nome]))
  useEffect(() => { import('./cidades.json').then((m) => setLista(m.default as unknown as Linha[])) }, [])
  const p = simples(texto.trim())
  const achadas = p.length < 2 ? [] : lista.filter(([n, o]) => simples(n).startsWith(p) || simples(o).startsWith(p)).slice(0, 6)
  const juntar = (c: Cidade) => { mudar([...cidades, c]); setTexto(''); setPonto(null); setMapa(false) }
  const centro = cidades.at(-1)
  const [cx, cy] = projetar(centro?.lat ?? 40, centro?.lng ?? 0)
  return (
    <div className="pilha">
      <span className="nota">Cidades</span>
      {cidades.length > 0 && <div className="cidades-escolhidas">{cidades.map((c, i) => <span key={`${c.nome}${i}`}>{c.nome}<button type="button" aria-label={`Tirar ${c.nome}`} onClick={() => mudar(cidades.filter((_, k) => k !== i))}><Icone nome="fechar" tamanho={15} /></button></span>)}</div>}
      <input className="entrada" type="search" placeholder="Procurar cidade" aria-label="Procurar cidade" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
      {achadas.length > 0 && <ul className="lista">{achadas.map(([n, o, a2, lat, lng]) => <li key={`${o}${lat}`}><button type="button" className="toque" onClick={() => juntar({ nome: n, pais: a2, lat, lng })}><strong>{n}</strong><span>{paises.get(a2) ?? a2}</span></button></li>)}</ul>}
      {p.length >= 2 && !achadas.length && lista.length > 0 && <p className="nota">Não está na lista. Marca-a no mapa.</p>}
      <button type="button" className="bt" onClick={() => setMapa(!mapa)}>{mapa ? 'Fechar mapa' : 'Marcar no mapa'}</button>
      {mapa && <>
        <Mapa visitados={new Set()} marcadores={[...cidades, ...(ponto ? [ponto] : [])].map((c) => ({ ...c, visitada: c !== ponto, viagemId: '' }))} tocar={setPonto} inicial={{ x: cx - 60, y: cy - 40, w: 120 }} />
        {ponto ? <div className="linha"><input ref={nomePonto} className="entrada" placeholder="Nome do sítio" aria-label="Nome do sítio" defaultValue={texto} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
          <button type="button" className="bt ouro" onClick={() => { const n = nomePonto.current!.value.trim(); if (n) juntar({ ...ponto, nome: n }); else nomePonto.current!.focus() }}>Juntar</button></div> : <p className="nota">Aproxima e toca no sítio.</p>}
      </>}
    </div>
  )
}

export async function apagarViagem(id: string) {
  // Os itens e as fotos vão com a viagem; as despesas ficam nas finanças.
  for (const x of await db.itensViagem.where('viagemId').equals(id).toArray()) await apagar('itensViagem', x.id)
  for (const x of await db.fotos.where('viagemId').equals(id).toArray()) await apagar('fotos', x.id)
  for (const x of await db.movimentos.where('viagemId').equals(id).toArray()) if (!x.deletedAt) await alterar('movimentos', x.id, { viagemId: '' })
  await apagar('viagens', id)
}

export function EditarViagem({ viagem, fechar }: { viagem: Partial<Viagem>; fechar: () => void }) {
  const [cidades, setCidades] = useState<Cidade[]>(viagem.cidades ?? [])
  const id = viagem.id
  return (
    <Folha titulo={id ? 'Editar viagem' : 'Nova viagem'} fechar={fechar}>
      <div className="form">
        <EscolherCidades cidades={cidades} mudar={setCidades} />
        <Formulario inicial={{ ...viagem, orcamento: viagem.orcamento || null }} campos={[
          { n: 'nome', r: 'Nome da viagem', dica: cidades[0]?.nome }, { n: 'inicio', r: 'Início', t: 'data', meio: true }, { n: 'fim', r: 'Fim', t: 'data', meio: true },
          { n: 'visitada', r: 'Já visitei', t: 'sim' }, { n: 'orcamento', r: 'Orçamento (€)', t: 'numero' },
          { n: 'alojamento', r: 'Alojamento' }, { n: 'transporte', r: 'Transporte' }, { n: 'notas', r: 'Notas', t: 'area' },
        ]} gravar={async (v) => {
          if (!cidades.length) throw new Error('Escolhe pelo menos uma cidade.')
          if (v.inicio && v.fim && String(v.fim) < String(v.inicio)) throw new Error('A data de fim é anterior à de início.')
          const dados = { ...v, nome: v.nome || cidades[0]!.nome, orcamento: v.orcamento ?? 0, cidades } as unknown as Viagem
          if (id) return alterar('viagens', id, dados)
          ir(`viagens/${await criar('viagens', dados)}`)
        }} apagar={id ? async () => { await apagarViagem(id); ir('viagens') } : undefined} />
      </div>
    </Folha>
  )
}
