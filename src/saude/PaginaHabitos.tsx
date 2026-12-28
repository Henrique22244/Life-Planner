import { useState } from 'react'
import { dataLonga, hoje, nomeMes, somarDias } from '../base/datas'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao } from '../ui/ui'
import { QuadradosMes } from './Habitos'
import { Ladrilhos } from './Ladrilhos'
import { useHabitos } from './useHabitos'

export function PaginaHabitos() {
  const [data, setData] = useState(hoje)
  const itens = useHabitos(data)
  return (
    <>
      <Cabeca titulo="Hábitos" sub={data === hoje() ? 'Hoje' : dataLonga(data)}>
        <button className="bt icone" aria-label="Dia anterior" onClick={() => setData(somarDias(data, -1))}><Icone nome="esquerda" /></button>
        <button className="bt icone" aria-label="Dia seguinte" disabled={data >= hoje()} onClick={() => setData(somarDias(data, 1))}><Icone nome="direita" /></button>
      </Cabeca>
      <Ladrilhos key={data} itens={itens} data={data} />
      <p className="nota" style={{ marginTop: 12 }}>A barra mostra a força do hábito: sobe quando cumpres e desce só um pouco quando falhas um dia. Num dia de folga, o que não fizeres não conta.</p>
      <div className="grelha" style={{ marginTop: 16 }}><Cartao titulo={nomeMes(data.slice(0, 7))}><QuadradosMes mes={data.slice(0, 7)} /></Cartao></div>
    </>
  )
}
