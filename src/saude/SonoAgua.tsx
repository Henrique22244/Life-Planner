import { useEffect, useState } from 'react'
import { guardarDiario } from '../base/db'
import { useMetas } from '../base/metas'
import { horasMin, num } from '../base/numeros'
import { useDiario } from '../base/useDiario'
import { Cartao } from '../ui/ui'

const COPO = 0.25

export function Agua({ data }: { data: string }) {
  const { copos: meta } = useMetas()
  const copos = useDiario(data).get('agua')?.numero ?? 0
  const cheio = Math.min(1, copos / meta)
  const mudar = (n: number) => guardarDiario(data, 'agua', { numero: Math.max(0, n) })
  return (
    <Cartao titulo="Água" icone="gota" area="viagens" lado={<span className="nota">{copos} de {meta} copos</span>}>
      <div className="linha">
        <svg width="66" height="84" viewBox="0 0 66 84" aria-hidden="true">
          <clipPath id="copo"><path d="M6 4h54l-7 74a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z" /></clipPath>
          <rect x="0" y={81 - 74 * cheio} width="66" height="84" fill="var(--viagens)" clipPath="url(#copo)" style={{ transition: 'y .35s' }} />
          <path d="M6 4h54l-7 74a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z" fill="none" stroke="var(--texto2)" strokeWidth="2.5" />
        </svg>
        <div className="cresce"><p className="valor">{num(copos * COPO, 2)} <small>de {num(meta * COPO, 2)} L</small></p>
          <div className="acoes" style={{ marginTop: 10 }}><button className="bt ouro mini" onClick={() => mudar(copos + 1)}>+ copo</button><button className="bt mini" onClick={() => mudar(copos + 2)}>+ garrafa</button>
            {copos > 0 && <button className="bt mini" onClick={() => mudar(copos - 1)}>Desfazer</button>}</div></div>
      </div>
    </Cartao>
  )
}

export function Sono({ data }: { data: string }) {
  const { sono: meta } = useMetas()
  const registado = useDiario(data).get('sono')?.numero
  const [h, setH] = useState(registado ?? meta)
  useEffect(() => setH(registado ?? meta), [registado, meta])
  const TICKS = 41
  const guardar = () => guardarDiario(data, 'sono', { numero: h })
  const pos = (i: number, r: number) => { const a = Math.PI * (1 - i / (TICKS - 1)); return [100 + r * Math.cos(a), 96 - r * Math.sin(a)] as const }
  const temValor = registado !== undefined
  const ate = Math.round((Math.min(12, h) / 12) * (TICKS - 1))
  const im = Math.round((meta / 12) * (TICKS - 1))
  return (
    <Cartao titulo="Sono" icone="lua" lado={<span className="nota">Meta: {horasMin(meta)}</span>}>
      <svg viewBox="0 0 200 104" role="img" aria-label={temValor ? `Dormiste ${horasMin(h)}` : 'Sono por registar'} style={{ width: '100%', maxWidth: 260, margin: '0 auto' }}>
        {Array.from({ length: TICKS }, (_, i) => {
          const [x1, y1] = pos(i, i === im ? 72 : 78)
          const [x2, y2] = pos(i, 92)
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i === im ? 'var(--texto)' : temValor && i <= ate ? 'var(--ouro)' : 'var(--trilho)'} strokeWidth="3" strokeLinecap="round" />
        })}
        <text x="100" y="82" textAnchor="middle" fill={temValor ? 'var(--texto)' : 'var(--texto3)'} fontSize="34" fontWeight="600">{horasMin(h)}</text>
      </svg>
      <input type="range" min="0" max="12" step="0.25" value={h} aria-label="Horas dormidas" onChange={(e) => setH(Number(e.target.value))}
        onPointerUp={guardar} onKeyUp={guardar} onBlur={() => temValor && h !== registado && guardar()} style={{ width: '100%', accentColor: 'var(--ouro)', height: 32 }} />
      <div className="linha entre"><p className="nota">{!temValor ? 'Arrasta para registar.' : h >= meta ? 'Meta cumprida.' : `Faltaram ${horasMin(meta - h)}. Reduz a carga no treino.`}</p>
        {!temValor && <button className="bt mini" onClick={guardar}>Foi isto</button>}</div>
    </Cartao>
  )
}
