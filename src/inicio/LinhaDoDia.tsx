import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../base/db'
import { Cartao } from '../ui/ui'

const [ABRE, FECHA] = [6, 24]
const horas = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60
const lugar = (h: number) => Math.max(0, Math.min(100, ((h - ABRE) / (FECHA - ABRE)) * 100))

/** A agenda de hoje sobre o céu do dia. */
export function LinhaDoDia({ data, agora }: { data: string; agora: number }) {
  const blocos = useLiveQuery(() => db.blocos.where('data').equals(data).filter((b) => !b.deletedAt).sortBy('inicio'), [data]) ?? []
  const d = new Date(agora)
  const h = d.getHours() + d.getMinutes() / 60
  return (
    <Cartao titulo="Agenda de hoje" icone="relogio" lado={<a className="nota" href="#/planeador/semana">Calendário</a>}>
      <div className="linha-dia" aria-hidden="true">
        {blocos.map((b) => <i key={b.id} style={{ left: `${lugar(horas(b.inicio))}%`, width: `${lugar(horas(b.fim)) - lugar(horas(b.inicio))}%` }} />)}
        {h >= ABRE && <b style={{ left: `${lugar(h)}%` }} />}
      </div>
      <div className="linha-dia-horas" aria-hidden="true">{[6, 9, 12, 15, 18, 21, 24].map((x) => <span key={x}>{x}h</span>)}</div>
      {blocos.length ? <ul className="lista" style={{ marginTop: 12 }}>{blocos.map((b) => <li key={b.id} className={horas(b.fim) < h ? 'passou' : ''}><span className="numero nota">{b.inicio}</span><strong className="cresce">{b.titulo}</strong><span className="etiqueta">{b.tipo}</span></li>)}</ul>
        : <a className="bt mini" style={{ marginTop: 12 }} href="#/planeador/semana">Marcar na agenda</a>}
    </Cartao>
  )
}
