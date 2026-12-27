import { useEffect, useState } from 'react'
import { dataLonga, hoje, somarDias } from '../base/datas'
import { guardarDiario } from '../base/db'
import { useDiario, useDiarioEntre } from '../base/useDiario'
import { EstantePequena } from '../estante/Estante'
import { Faixa } from '../ui/Faixa'
import { Icone } from '../ui/icones'
import { Cartao } from '../ui/ui'
import { Cara, EscolherHumor } from './Humor'
import { Respirar } from './Respirar'
import './vida.css'

function Escrever({ data, chave, texto, rotulo, dica, area }: { data: string; chave: string; texto: string; rotulo: string; dica?: string; area?: boolean }) {
  const [v, setV] = useState(texto)
  useEffect(() => setV(texto), [texto, data])
  const props = { className: 'entrada', value: v, placeholder: dica, 'aria-label': rotulo, onChange: (e: { target: { value: string } }) => setV(e.target.value), onBlur: () => { if (v.trim() !== texto) guardarDiario(data, chave, { texto: v.trim() }) } }
  return area ? <textarea rows={7} {...props} /> : <input {...props} />
}

export function Diario() {
  const [data, setData] = useState(hoje)
  const d = useDiario(data)
  const semana = Array.from({ length: 14 }, (_, i) => somarDias(hoje(), i - 13))
  const recentes = useDiarioEntre(semana[0]!, hoje())
  const escritos = new Set(recentes.filter((x) => x.texto.trim() || (x.chave === 'humor' && x.numero)).map((x) => x.data)).size
  const humor = new Map(recentes.filter((x) => x.chave === 'humor').map((x) => [x.data, x.numero]))
  const energia = d.get('energia')?.numero ?? 0
  return (
    <>
      <Faixa cena="lanternas" n={escritos} titulo="Diário" sub={`${dataLonga(data)}. ${escritos} de 14 dias com registo`}>
        <button className="bt icone" aria-label="Dia anterior" onClick={() => setData(somarDias(data, -1))}><Icone nome="esquerda" /></button>
        <button className="bt icone" aria-label="Dia seguinte" disabled={data >= hoje()} onClick={() => setData(somarDias(data, 1))}><Icone nome="direita" /></button>
      </Faixa>
      <div className="grelha g2">
        <div className="lado">
          <Cartao titulo="Como estás, a sério?"><EscolherHumor data={data} />
            <h2 style={{ margin: '18px 0 8px' }}>Energia</h2>
            <div className="energia" role="group" aria-label="Energia de 1 a 5">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`Energia ${n}`} aria-pressed={n <= energia} onClick={() => guardarDiario(data, 'energia', { numero: n === energia ? 0 : n })} />)}</div>
          </Cartao>
          <Cartao titulo="Três coisas boas"><div className="pilha">{['bom1', 'bom2', 'bom3'].map((c, i) => <Escrever key={c} data={data} chave={c} texto={d.get(c)?.texto ?? ''} rotulo={`Coisa boa ${i + 1}`} />)}</div></Cartao>
        </div>
        <div className="lado">
          <Cartao titulo="Em que estás a pensar"><Escrever data={data} chave="pensar" texto={d.get('pensar')?.texto ?? ''} rotulo="Em que estás a pensar" area /></Cartao>
          <Respirar />
        </div>
      </div>
      <div className="grelha" style={{ marginTop: 16 }}><EstantePequena /><Cartao titulo="Últimas duas semanas"><div className="fila-humor">{semana.map((s) => <button key={s} aria-label={`Abrir ${dataLonga(s)}`} aria-pressed={s === data} onClick={() => setData(s)}>{humor.get(s) ? <Cara n={humor.get(s)!} tamanho={34} /> : <i />}<span>{Number(s.slice(8))}</span></button>)}</div></Cartao></div>
    </>
  )
}
