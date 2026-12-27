import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { diasDaSemana, diaSemana, hoje } from '../base/datas'
import { guardarDiario } from '../base/db'
import { useMetas } from '../base/metas'
import { horasMin, num } from '../base/numeros'
import { useDiario, useDiarioEntre } from '../base/useDiario'
import { Cartao, useSuave } from '../ui/ui'
import './objetos.css'

const COPO = 0.25
const VIDRO = 'M14 22h92l-11 112a10 10 0 0 1-10 9H35a10 10 0 0 1-10-9z'
const ONDA = `M-150 4q15-7 30 0${'t30 0'.repeat(13)}v150H-150z`
/** Para onde salta cada gota do salpico. */
const SALPICOS = [[-26, -20], [-15, -32], [-5, -24], [8, -36], [17, -22], [27, -27]] as const
const BOLHAS = [[38, 2.2], [50, 1.5], [59, 2.6], [70, 1.7], [80, 2]] as const

export function Agua({ data }: { data: string }) {
  const { copos: meta } = useMetas()
  const copos = useDiario(data).get('agua')?.numero ?? 0
  const cheio = Math.min(1, copos / meta)
  const [deita, setDeita] = useState(0)
  const [mexe, setMexe] = useState(0)
  const nivel = { transform: `translateY(${copos ? 139 - 106 * cheio : 155}px)` }
  const mudar = (n: number) => { setMexe(mexe + 1); if (n > copos) setDeita(deita + 1); guardarDiario(data, 'agua', { numero: Math.max(0, n) }) }
  return (
    <Cartao titulo="Água" icone="gota" area="viagens" lado={<span className="nota numero">{copos} de {meta} copos</span>}>
      <div className="agua">
        <svg viewBox="0 0 120 150" aria-hidden="true" data-meta={cheio === 1 || undefined}>
          <defs>
            <clipPath id="copo"><path d={VIDRO} /></clipPath>
            <linearGradient id="agua-cor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="a1" /><stop offset="0.75" className="a2" /></linearGradient>
            <linearGradient id="agua-luz"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" /><stop offset="0.85" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0.28" /></linearGradient>
          </defs>
          <ellipse className="pouso" cx="60" cy="145" rx="42" ry="4" />
          <path className="fundo-copo" d={VIDRO} />
          {/* O jorro fica por trás da água: some-se na superfície, seja qual for o nível. */}
          {deita > 0 && <g key={deita} className="jorro"><path d="M60 0v136" /><path className="fio" d="M58.500 0v136" /></g>}
          <g clipPath="url(#copo)">
            <g className="nivel" style={nivel}>
              <g key={mexe} className={mexe ? 'agitada' : undefined}>
                <path className="onda-tras" d={ONDA} /><path className="onda-frente" d={ONDA} />
                {copos > 0 && <g className="gelo"><rect x="36" y="0" width="20" height="20" rx="5" transform="rotate(-14 46 10)" /><rect x="65" y="3" width="17" height="17" rx="4.500" transform="rotate(18 73 11)" /></g>}
              </g>
              {deita > 0 && <g key={`b${deita}`} className="bolhas">{BOLHAS.map(([x, r], i) => <circle key={x} cx={x} cy="58" r={r} style={{ '--i': i } as CSSProperties} />)}</g>}
            </g>
            <path fill="url(#agua-luz)" d={VIDRO} />
            <path className="marcas" d="M88 112.500h10M88 86h14M88 59.500h10" />
          </g>
          {deita > 0 && <g style={nivel}><g key={deita} className="salpicos"><ellipse cx="60" cy="4" rx="13" ry="3" />{SALPICOS.map(([x, y]) => <circle key={x} cx="60" cy="2" r={Math.abs(x) > 16 ? 1.7 : 2.4} style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties} />)}</g></g>}
          <path className="vidro" d={VIDRO} /><path className="reflexo-copo" d="M25 34l6 66" />
        </svg>
        <div><p className="valor"><span key={copos} className="sobe">{num(copos * COPO, 2)}</span> <small>de {num(meta * COPO, 2)} L</small></p>
          <p className="nota">{cheio === 1 ? 'Meta de hoje cumprida' : meta - copos === 1 ? 'Falta 1 copo' : `Faltam ${meta - copos} copos`}</p>
          {meta <= 24 && <div className="gotas" aria-hidden="true">{Array.from({ length: meta }, (_, i) => <i key={i} className={i < copos ? 'cheia' : ''} />)}</div>}
          <div className="acoes" style={{ marginTop: 12 }}><button className="bt ouro" onClick={() => mudar(copos + 1)}>+ copo</button><button className="bt" onClick={() => mudar(copos + 2)}>+ garrafa</button>
            {copos > 0 && <button className="bt" onClick={() => mudar(copos - 1)}>− copo</button>}</div></div>
      </div>
    </Cartao>
  )
}

const MAX = 12
const ESTRELAS = [[36, 30], [84, 12], [128, 44], [196, 20], [246, 40], [272, 14], [170, 60], [14, 62], [110, 74], [222, 66], [60, 52], [288, 58]] as const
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
  const [pegou, setPegou] = useState(false)
  const [cadente, setCadente] = useState(0)
  useEffect(() => { if (!arrasta.current) setH(registado ?? meta) }, [registado, meta])
  const temValor = registado !== undefined
  // A estrela cadente só passa quando a noite chega à meta, não a cada acerto.
  const guardar = (n = h) => { if (n >= meta && (registado ?? 0) < meta) setCadente(cadente + 1); return guardarDiario(data, 'sono', { numero: n }) }
  const mover = (e: PointerEvent) => {
    if (!arrasta.current) return
    const c = svg.current!.getBoundingClientRect()
    const [x, y] = [((e.clientX - c.left) / c.width) * 300 - CX, CY - ((e.clientY - c.top) / c.height) * 158]
    // Abaixo do horizonte a lua fica na ponta mais próxima.
    const a = y < 0 ? (x < 0 ? Math.PI : 0) : Math.atan2(y, x)
    setH(Math.round((1 - a / Math.PI) * MAX * 4) / 4)
  }
  const largar = () => { if (arrasta.current) { arrasta.current = false; setPegou(false); guardar() } }
  const tecla = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key]
    if (!d) return
    e.preventDefault()
    const n = Math.max(0, Math.min(MAX, h + d))
    setH(n)
    guardar(n)
  }
  const [x, y] = noArco(useSuave(h, pegou))
  const [ax, ay] = noArco(useSuave(temValor || pegou ? h : 0, pegou))
  const [mx, my] = noArco(meta, R + 24)
  const [ix, iy] = noArco(0)
  const [fx, fy] = noArco(MAX)
  return (
    <Cartao titulo="Sono" icone="lua" className="noturno" lado={<span className="nota">Meta: {horasMin(meta)}</span>}>
      <svg ref={svg} className="ceu-sono" viewBox="0 0 300 158">
        <defs><linearGradient id="sono-cor"><stop offset="0" stopColor="#8f7bff" /><stop offset="0.6" stopColor="#c3b2ff" /><stop offset="1" stopColor="#ffe0a3" /></linearGradient><radialGradient id="sono-halo"><stop offset="0.35" stopColor="#fdf3d3" stopOpacity="0.55" /><stop offset="1" stopColor="#fdf3d3" stopOpacity="0" /></radialGradient></defs>
        {/* Quanto mais perto da meta, mais estrelas acesas. */}
        <g className="estrelinhas">{ESTRELAS.map(([a, b], i) => <circle key={a} cx={a} cy={b} r={i % 3 ? 1.3 : 1.9} className={(temValor || pegou) && (i + 1) / ESTRELAS.length <= h / meta ? 'acesa' : ''} style={{ '--i': i } as CSSProperties} />)}</g>
        {cadente > 0 && <path key={cadente} className="cadente" d="M52 6l70 34" />}
        <path className="arco" d={`M${ix} ${iy}A${R} ${R} 0 0 1 ${fx} ${fy}`} />
        {(temValor || pegou) && h > 0 && <path className="arco feito-sono" d={`M${ix} ${iy}A${R} ${R} 0 0 1 ${ax} ${ay}`} />}
        <circle className="meta-sono" cx={mx} cy={my} r="3.5" />
        <text x={CX} y={CY - 14} textAnchor="middle" className="horas" opacity={temValor ? 1 : 0.65}>{horasMin(h)}</text>
        <text x={CX} y={CY + 10} textAnchor="middle" className="frase-sono">{!temValor ? 'Arrasta a lua' : h >= meta ? 'Boa noite de sono' : `Faltaram ${horasMin(meta - h)}`}</text>
        <g className="lua" data-boa={(temValor && h >= meta) || undefined} transform={`translate(${x} ${y})`} role="slider" tabIndex={0} aria-label="Horas dormidas" aria-valuemin={0} aria-valuemax={MAX} aria-valuenow={h} aria-valuetext={temValor ? horasMin(h) : 'por registar'}
          onPointerDown={(e) => { arrasta.current = true; setPegou(true); e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={mover} onPointerUp={largar} onPointerCancel={largar} onKeyDown={tecla}>
          <circle r="30" fill="transparent" /><clipPath id="disco"><circle r="16" /></clipPath><circle r="34" className="halo-lua" fill="url(#sono-halo)" />
          <g className="corpo-lua"><circle r="16" className="disco" /><g className="manchas"><circle cx="-5" cy="-4" r="3" /><circle cx="5" cy="5" r="2.200" /><circle cx="4" cy="-7" r="1.500" /></g><g clipPath="url(#disco)"><circle r="17" className="sombra" style={{ transform: `translateX(${34 * Math.min(1, h / meta)}px)` }} /></g></g>
        </g>
      </svg>
      {!temValor && <button className="bt largo" onClick={() => guardar()}>Dormi {horasMin(h)}</button>}
      <div className="capsulas" aria-hidden="true">{semana.map((d, i) => { const n = noites.get(d) ?? 0; return <span key={d} className={d === hoje() ? 'hoje' : ''}><b><i style={{ transform: `scaleY(${Math.min(1, n / meta)})`, transitionDelay: `${i * 40}ms` }} /></b>{diaSemana(d).charAt(0).toUpperCase()}</span> })}</div>
    </Cartao>
  )
}
