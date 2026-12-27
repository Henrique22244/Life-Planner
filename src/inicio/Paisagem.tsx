import { useEffect, useRef, type ReactNode } from 'react'
import { Planta, type Cor } from '../ui/Planta'
import type { Ceu } from './pontos'
import './paisagem.css'

const PINHEIROS: [number, number, number][] = [[372, 236, 1], [396, 240, 0.8], [420, 238, 1.1], [120, 226, 1.2], [150, 230, 0.9], [905, 232, 1.1], [930, 236, 0.85], [955, 233, 1.2], [1090, 230, 1], [1116, 234, 1.2]]
const ESTRELAS: [number, number, number][] = [[60, 40, 1.4], [150, 90, 1], [240, 30, 1.2], [330, 110, 1], [415, 55, 1.6], [470, 24, 1], [540, 86, 1.2], [610, 42, 1], [660, 118, 1.3], [720, 28, 1.5], [900, 52, 1], [960, 104, 1.4], [1030, 36, 1.1], [1110, 80, 1.5], [1160, 28, 1]]
const Nuvem = ({ x, y, e }: { x: number; y: number; e: number }) => <g transform={`translate(${x} ${y}) scale(${e})`}><path className="nuvem" d="M0 30a14 14 0 0 1 14-14 22 22 0 0 1 42-6 17 17 0 0 1 30 8 12 12 0 0 1 0 24H12A12 12 0 0 1 0 30z" /></g>

/** Cena do dia: o céu segue a hora e cada hábito é uma planta que abre quando se cumpre. */
export function Paisagem({ ceu, plantas, completo, children }: { ceu: Ceu; plantas: { id: string; cor: Cor; fase: 0 | 1 | 2 }[]; completo: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  // Fora do ecrã nada se mexe: poupa bateria.
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => ref.current?.classList.toggle('parada', !e!.isIntersecting))
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  const noite = ceu === 'noite'
  return (
    <section ref={ref} className="paisagem" data-ceu={ceu} aria-label="O teu jardim de hoje">
      <svg className="cena" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="c1" /><stop offset="0.55" className="c2" /><stop offset="0.85" className="c3" /></linearGradient>
          <radialGradient id="brilho"><stop offset="0" className="b1" /><stop offset="1" className="b0" /></radialGradient>
        </defs>
        <rect width="1200" height="340" fill="url(#ceu)" />
        {noite && <g className="estrelas">{ESTRELAS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>}
        <circle className="halo" cx="800" cy={ceu === 'dia' ? 74 : noite ? 78 : 178} r="130" fill="url(#brilho)" />
        {completo && <g className="raios">{Array.from({ length: 16 }, (_, i) => <path key={i} d="M800 178l-9-250h18z" transform={`rotate(${i * 22.5} 800 178)`} />)}</g>}
        <circle className="astro" cx="800" cy={ceu === 'dia' ? 74 : noite ? 78 : 178} r={noite ? 24 : 32} />
        {noite && <g className="crateras"><circle cx="792" cy="72" r="5" /><circle cx="808" cy="84" r="3.500" /><circle cx="804" cy="66" r="2.500" /></g>}
        <g className="deriva"><Nuvem x={520} y={62} e={1.1} /><Nuvem x={980} y={48} e={0.9} /><Nuvem x={210} y={120} e={0.8} /></g>
        <path className="monte1" d="M0 196c120-34 210-30 330-6s220-34 350-20 210 34 320 12 150-20 200-12v170H0z" />
        <path className="lago" d="M0 214h1200v60H0z" />
        <g className="reflexo"><path d="M770 222h60M758 231h84M778 240h46M766 249h66" /></g>
        <g className="barco"><path d="M560 226h34l-6 8h-22z" /><path className="vela" d="M576 224v-24l15 22zM573 224v-18l-11 17z" /></g>
        <path className="monte2" d="M0 236c90-18 190-14 300 6s240 26 350 10 200-34 330-14 160 8 220-2v104H0z" />
        {PINHEIROS.map(([x, y, e]) => <path key={x} className="pinheiro" transform={`translate(${x} ${y}) scale(${e})`} d="M0-46l10 18H5l9 16H4v14h-8v-14h-10l9-16h-5z" />)}
        <g className="casa" transform="translate(842 214)"><circle className="luz" cx="17" cy="14" r="46" fill="url(#brilho)" /><path className="telhado" d="M-5 6L17-13 39 6z" /><path className="parede" d="M0 6h34v23H0z" /><path className="telhado" d="M26-12h5v10h-5z" /><path className="janela" d="M5 12h8v8H5zM20 12h8v17h-8z" /></g>
        {(completo || ceu === 'dia') && <g className="balao"><path className="b-a" d="M680 60a24 24 0 0 1 48 0c0 16-14 24-18 34h-12c-4-10-18-18-18-34z" /><path className="b-b" d="M695 60c0-14 4-24 9-24s9 10 9 24-3 24-5 34h-8c-2-10-5-20-5-34z" /><path className="b-c" d="M699 101h10v8h-10zM698 94l2 7M710 94l-2 7" /></g>}
        <path className="relva" d="M0 282c150-22 290-8 430 2s300-20 440-12 220 14 330-4v72H0z" />
        {noite && <g className="pirilampos">{[[430, 262], [520, 286], [640, 254], [745, 282], [880, 262], [240, 270], [1020, 274]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.200" />)}</g>}
      </svg>
      <div className="canteiro" aria-hidden="true">{plantas.map((p, i) => <span key={p.id} style={{ '--i': i % 5 } as React.CSSProperties}><Planta cor={p.cor} fase={p.fase} /></span>)}</div>
      <div className="paisagem-texto">{children}</div>
    </section>
  )
}
