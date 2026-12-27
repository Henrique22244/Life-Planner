import { useState } from 'react'
import { dataCurta, hoje } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { duracao, num, soma } from '../base/numeros'
import type { Cardio as TCardio } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { Grafico } from '../ui/graficos'

export const ritmo = (c: TCardio) => (c.km > 0 ? `${duracao((c.minutos * 60) / c.km)} /km` : '')

export function EditarCardio({ cardio, fechar }: { cardio: Partial<TCardio>; fechar: () => void }) {
  const id = cardio.id
  return (
    <Folha titulo={id ? 'Editar cardio' : 'Registar cardio'} fechar={fechar}>
      <Formulario inicial={{ data: hoje(), tipo: 'Corrida', ...cardio }} campos={[
        { n: 'tipo', r: 'Tipo', sugestoes: ['Corrida', 'Passadeira', 'Bicicleta', 'Elíptica', 'Remo', 'Natação', 'Caminhada'], obrig: true, meio: true },
        { n: 'data', r: 'Dia', t: 'data', obrig: true, meio: true },
        { n: 'minutos', r: 'Duração (min)', t: 'numero', obrig: true, meio: true }, { n: 'km', r: 'Distância (km)', t: 'numero', meio: true },
        { n: 'pulsacao', r: 'Pulsação média (bpm)', t: 'numero' },
      ]} gravar={(v) => {
        const dados = { ...v, km: v.km ?? 0, pulsacao: v.pulsacao ?? 0 } as unknown as TCardio
        return id ? alterar('cardio', id, dados) : criar('cardio', dados)
      }} apagar={id ? () => apagar('cardio', id) : undefined} />
    </Folha>
  )
}

export function Cardio() {
  const lista = [...useVivos('cardio')].sort((a, b) => b.data.localeCompare(a.data))
  const [editar, setEditar] = useState<Partial<TCardio> | null>(null)
  const comKm = [...lista].reverse().filter((c) => c.km > 0).slice(-20)
  return (
    <>
      <Cabeca titulo="Cardio" sub={lista.length ? `${num(soma(lista, (c) => c.km))} km em ${lista.length} ${lista.length === 1 ? 'sessão' : 'sessões'}` : undefined}><button className="bt ouro" onClick={() => setEditar({})}><Icone nome="mais" />Registar cardio</button></Cabeca>
      <div className="grelha g2">
        <Cartao titulo="Sessões">{lista.length ? <ul className="lista">{lista.map((c) => (
          <li key={c.id}><button className="toque" onClick={() => setEditar(c)}><strong>{c.tipo}</strong><span>{dataCurta(c.data)} · {[`${num(c.minutos)} min`, c.km > 0 && `${num(c.km, 2)} km`, ritmo(c), c.pulsacao > 0 && `${num(c.pulsacao, 0)} bpm`].filter(Boolean).join(' · ')}</span></button></li>
        ))}</ul> : <Vazio desenho="montanha" texto="Regista a primeira corrida ou caminhada." />}</Cartao>
        {comKm.length > 1 && <Cartao titulo="Distância por sessão"><Grafico tipo="colunas" rotulos={comKm.map((c, i) => `${dataCurta(c.data)}${comKm.findIndex((x) => x.data === c.data) !== i ? ' ' : ''}`)} formato={(v) => `${num(v, 2)} km`} series={[{ nome: 'Distância', cor: 'var(--saude)', valores: comKm.map((c) => c.km) }]} /></Cartao>}
      </div>
      {editar && <EditarCardio cardio={editar} fechar={() => setEditar(null)} />}
    </>
  )
}
