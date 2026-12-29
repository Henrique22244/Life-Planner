import { useState } from 'react'
import { dataLonga, hoje, nomeMes, somarDias } from '../base/datas'
import type { Habito } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao } from '../ui/ui'
import { QuadradosMes } from './Habitos'
import { EditarHabito } from './EditarHabito'
import { proximaVez } from './folgas'
import { Ladrilhos } from './Ladrilhos'
import { useHabitos } from './useHabitos'

export function PaginaHabitos() {
  const [data, setData] = useState(hoje)
  const itens = useHabitos(data)
  const [editar, setEditar] = useState<Habito | null>(null)
  const noutroDia = itens.filter((x) => x.foraDoDia)
  return (
    <>
      <Cabeca titulo="Hábitos" sub={data === hoje() ? 'Hoje' : dataLonga(data)}>
        <button className="bt icone" aria-label="Dia anterior" onClick={() => setData(somarDias(data, -1))}><Icone nome="esquerda" /></button>
        <button className="bt icone" aria-label="Dia seguinte" disabled={data >= hoje()} onClick={() => setData(somarDias(data, 1))}><Icone nome="direita" /></button>
      </Cabeca>
      <Ladrilhos key={data} itens={itens} data={data} />
      <p className="nota" style={{ marginTop: 12 }}>A barra mostra a força do hábito: sobe quando cumpres e desce só um pouco quando falhas um dia. Num dia de folga, o que não fizeres não conta.</p>
      {noutroDia.length > 0 && <div style={{ marginTop: 16 }}><Cartao titulo="Noutro dia"><ul className="lista">{noutroDia.map(({ h }) => (
        <li key={h.id}><button className="toque" onClick={() => setEditar(h)}><strong>{h.nome}</strong><span>De {h.cada!.dias} em {h.cada!.dias} dias · a seguir: {dataLonga(proximaVez(h.cada!, data))}</span></button></li>
      ))}</ul></Cartao></div>}
      {editar && <EditarHabito habito={editar} fechar={() => setEditar(null)} />}
      <div className="grelha" style={{ marginTop: 16 }}><Cartao titulo={nomeMes(data.slice(0, 7))}><QuadradosMes mes={data.slice(0, 7)} /></Cartao></div>
    </>
  )
}
