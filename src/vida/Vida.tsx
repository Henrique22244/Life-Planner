import { useLiveQuery } from 'dexie-react-hooks'
import type { CSSProperties } from 'react'
import { hoje } from '../base/datas'
import { db, guardarDiario } from '../base/db'
import { Cabeca, Cartao } from '../ui/ui'
import { AREAS_VIDA, avaliacoes, pontosVida } from './roda'
import './vida.css'

const C = 160
const R = 128
const ponto = (r: number, a: number) => `${(C + r * Math.sin(a)).toFixed(1)} ${(C - r * Math.cos(a)).toFixed(1)}`
const fatia = (r: number, i: number) => { const [a, b] = [(i * Math.PI) / 4 + 0.02, ((i + 1) * Math.PI) / 4 - 0.02]; return `M${C} ${C}L${ponto(r, a)}A${r} ${r} 0 0 1 ${ponto(r, b)}z` }

export function Vida() {
  const linhas = useLiveQuery(async () => (await db.diario.where('chave').startsWith('vida:').toArray()).filter((d) => !d.deletedAt), []) ?? []
  const m = avaliacoes(linhas)
  const nota = pontosVida(m)
  const comAntes = new Map([...m].filter(([, x]) => x.antes !== null).map(([a, x]) => [a, { agora: x.antes! }]))
  const mudou = comAntes.size === m.size && m.size ? nota - pontosVida(comAntes) : 0
  return (
    <>
      <Cabeca titulo="Roda da vida" sub={nota ? `Nota ${nota} em 100${mudou ? `, ${mudou > 0 ? 'mais' : 'menos'} ${Math.abs(mudou)} do que da última vez` : ''}` : undefined} />
      <div className="grelha g2">
        <Cartao>
          <svg className="roda" viewBox="-62 0 444 320" role="img" aria-label={AREAS_VIDA.map(([a, nome]) => `${nome}: ${m.get(a)?.agora ?? 'por avaliar'}`).join(', ')}>
            {AREAS_VIDA.map(([a, nome, cor], i) => {
              const v = m.get(a)
              const meio = ((i + 0.5) * Math.PI) / 4
              return <g key={a} data-cor={cor}><path className="vazia" d={fatia(R, i)} />{v && <path className="cheia" d={fatia((R * v.agora) / 10, i)} />}
                {v?.antes && <path className="antes" d={`M${ponto((R * v.antes) / 10, (i * Math.PI) / 4 + 0.04)}A${(R * v.antes) / 10} ${(R * v.antes) / 10} 0 0 1 ${ponto((R * v.antes) / 10, ((i + 1) * Math.PI) / 4 - 0.04)}`} />}
                <text x={C + 138 * Math.sin(meio)} y={C - 142 * Math.cos(meio) + 4} textAnchor={Math.sin(meio) > 0 ? 'start' : 'end'}>{nome}</text></g>
            })}
            <circle cx={C} cy={C} r="25" className="centro" /><text className="nota-vida" x={C} y={C + 7} textAnchor="middle">{nota || '?'}</text>
          </svg>
          {comAntes.size > 0 && <div className="legenda"><span><i className="tracejado" />Da última vez</span></div>}
        </Cartao>
        <Cartao titulo="Como está cada área hoje">
          <div className="avaliar">{AREAS_VIDA.map(([a, nome, cor]) => {
            const v = m.get(a)?.agora ?? 0
            return <label key={a} data-cor={cor}><span className="linha entre"><span>{nome}</span><strong className="numero">{v || '–'}</strong></span>
              <input type="range" min="1" max="10" value={v || 1} style={{ '--v': `${((v || 1) - 1) / 0.09}%` } as CSSProperties} className={v ? '' : 'por-avaliar'} aria-valuetext={v ? `${v} em 10` : 'por avaliar'} onChange={(e) => guardarDiario(hoje(), `vida:${a}`, { numero: Number(e.target.value) })} /></label>
          })}</div>
        </Cartao>
      </div>
    </>
  )
}
