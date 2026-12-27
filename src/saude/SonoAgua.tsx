import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { diasDaSemana, diaSemana, hoje } from '../base/datas'
import { guardarDiario } from '../base/db'
import { useMetas } from '../base/metas'
import { horasMin, num } from '../base/numeros'
import { useDiario, useDiarioEntre } from '../base/useDiario'
import { Cartao } from '../ui/ui'
import './objetos.css'

const COPO = 0.25

export function Agua({ data }: { data: string }) {
  const { copos: meta } = useMetas()
  const copos = useDiario(data).get('agua')?.numero ?? 0
  const cheio = Math.min(1, copos / meta)
  const [deita, setDeita] = useState(0)
  const mudar = (n: number) => { if (n > copos) setDeita(deita + 1); guardarDiario(data, 'agua', { numero: Math.max(0, n) }) }
  return (
    <Cartao titulo="Água" icone="gota" area="viagens" lado={<span className="nota numero">{copos} de {meta} copos</span>}>
      <div className="agua">
        <svg viewBox="0 0 120 150" aria-hidden="true">
          <clipPath id="copo"><path d="M14 22h92l-11 112a10 10 0 0 1-10 9H35a10 10 0 0 1-10-9z" /></clipPath>
          <g clipPath="url(#copo)">
            <rect className="fundo-copo" width="120" height="150" />
            <g className="nivel" style={{ transform: `translateY(${143 - 112 * cheio}px)` }}><path className="liquido" d="M-60 4q15-8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0v150H-60z" />{copos > 0 && <g className="gelo"><rect x="36" y="2" width="20" height="20" rx="4" transform="rotate(-14 46 12)" /><rect x="64" y="5" width="18" height="18" rx="4" transform="rotate(18 73 14)" /></g>}</g>
          </g>
          {deita > 0 && <path key={deita} className="jorro" d="M60 0v60" />}
          <path className="vidro" d="M14 22h92l-11 112a10 10 0 0 1-10 9H35a10 10 0 0 1-10-9z" /><path className="reflexo-copo" d="M27 34l7 78" />
        </svg>
        <div><p className="valor">{num(copos * COPO, 2)} <small>de {num(meta * COPO, 2)} L</small></p>
          <div className="acoes" style={{ marginTop: 12 }}><button className="bt ouro" onClick={() => mudar(copos + 1)}>+ copo</button><button className="bt" onClick={() => mudar(copos + 2)}>+ garrafa</button>
            {copos > 0 && <button className="bt" onClick={() => mudar(copos - 1)}>− copo</button>}</div></div>
      </div>
    </Cartao>
  )
}

const MAX = 12
const [CX, CY, R] = [150, 128, 104]
const noArco = (h: number, r = R) => { const a = Math.PI * (1 - h / MAX); return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const }

export function Sono({ data }: { data: string }) {
  const { sono: meta } = useMetas()
  const registado = useDiario(data).get('sono')?.numero
  const semana = diasDaSemana(data)
  const noites = new Map(useDiarioEntre(semana[0]!, semana[6]!).filter((d) => d.chave === 'sono').map((d) => [d.data, d.numero]))
  const [h, setH] = useState(registado ?? meta)
  const svg = useRef<SVGSVGElement>(null)
  const arrasta = useRef(false)
  useEffect(() => { if (!arrasta.current) setH(registado ?? meta) }, [registado, meta])
  const temValor = registado !== undefined
  const guardar = (n = h) => guardarDiario(data, 'sono', { numero: n })
  const mover = (e: PointerEvent) => {
    if (!arrasta.current) return
    const c = svg.current!.getBoundingClientRect()
    const [x, y] = [((e.clientX - c.left) / c.width) * 300 - CX, CY - ((e.clientY - c.top) / c.height) * 158]
    // Abaixo do horizonte a lua fica na ponta mais próxima.
    const a = y < 0 ? (x < 0 ? Math.PI : 0) : Math.atan2(y, x)
    setH(Math.round((1 - a / Math.PI) * MAX * 4) / 4)
  }
  const largar = () => { if (arrasta.current) { arrasta.current = false; guardar() } }
  const tecla = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key]
    if (!d) return
    e.preventDefault()
    const n = Math.max(0, Math.min(MAX, h + d))
    setH(n)
    guardar(n)
  }
  const [x, y] = noArco(h)
  const [mx, my] = noArco(meta, R + 24)
  const [ix, iy] = noArco(0)
  const [fx, fy] = noArco(MAX)
  return (
    <Cartao titulo="Sono" icone="lua" className="noturno" lado={<span className="nota">Meta: {horasMin(meta)}</span>}>
      <svg ref={svg} className="ceu-sono" viewBox="0 0 300 158">
        <g className="estrelinhas">{[[36, 30], [84, 12], [128, 44], [196, 20], [246, 40], [272, 14], [170, 60]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.3" />)}</g>
        <path className="arco" d={`M${ix} ${iy}A${R} ${R} 0 0 1 ${fx} ${fy}`} />
        {temValor && h > 0 && <path className="arco feito-sono" d={`M${ix} ${iy}A${R} ${R} 0 0 1 ${x} ${y}`} />}
        <circle className="meta-sono" cx={mx} cy={my} r="3.5" />
        <text x={CX} y={CY - 14} textAnchor="middle" className="horas" opacity={temValor ? 1 : 0.65}>{horasMin(h)}</text>
        <text x={CX} y={CY + 10} textAnchor="middle" className="frase-sono">{!temValor ? 'Arrasta a lua' : h >= meta ? 'Boa noite de sono' : `Faltaram ${horasMin(meta - h)}`}</text>
        <g className="lua" transform={`translate(${x} ${y})`} role="slider" tabIndex={0} aria-label="Horas dormidas" aria-valuemin={0} aria-valuemax={MAX} aria-valuenow={h} aria-valuetext={temValor ? horasMin(h) : 'por registar'}
          onPointerDown={(e) => { arrasta.current = true; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={mover} onPointerUp={largar} onPointerCancel={largar} onKeyDown={tecla}>
          <circle r="30" fill="transparent" /><clipPath id="disco"><circle r="16" /></clipPath><circle r="16" className="disco" /><circle r="17" cx={34 * Math.min(1, h / meta)} className="sombra" clipPath="url(#disco)" />
        </g>
      </svg>
      {!temValor && <button className="bt largo" onClick={() => guardar()}>Dormi {horasMin(h)}</button>}
      <div className="capsulas" aria-hidden="true">{semana.map((d) => { const n = noites.get(d) ?? 0; return <span key={d} className={d === hoje() ? 'hoje' : ''}><b><i style={{ transform: `scaleY(${Math.min(1, n / meta)})` }} /></b>{diaSemana(d).charAt(0).toUpperCase()}</span> })}</div>
    </Cartao>
  )
}
