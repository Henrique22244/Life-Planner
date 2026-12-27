import type { ReactNode } from 'react'
import { ceuDe, type Ceu } from '../inicio/pontos'
import '../inicio/paisagem.css'
import './faixa.css'

const lista = (n: number) => Array.from({ length: n }, (_, i) => i)

/** Jardim das finanças: mais uma árvore de cada vez que o património duplica, a partir de 500 €. */
export const arvores = (valor: number) => (valor < 500 ? 0 : Math.min(9, Math.floor(Math.log2(valor / 250))))

const LUGARES: [x: number, y: number, e: number][] = [[1010, 152, 1], [930, 156, 0.85], [1096, 156, 0.9], [856, 158, 1.05], [1160, 160, 0.8], [780, 160, 0.8], [1052, 166, 0.7], [706, 162, 0.95], [896, 168, 0.65]]
const CENAS: Record<string, (n: number) => ReactNode> = {
  jardim: (n) => <>{LUGARES.slice(0, n).map(([x, y, e], i) => <g key={x} transform={`translate(${x} ${y}) scale(${e})`}><path className="tronco" d="M-3 0v-26h6V0z" /><circle className="copa" cy="-40" r="23" />{i < n - 1 || <circle className="copa nova" cy="-40" r="23" />}<g className="fruto"><circle cx="-9" cy="-42" r="3.4" /><circle cx="8" cy="-48" r="3.4" /><circle cx="4" cy="-31" r="3.4" /></g></g>)}
    {n < 9 && <path className="rebento" transform={`translate(${LUGARES[n]![0]} ${LUGARES[n]![1]})`} d="M0 0v-9M0-7c-5-5-9-4-11-2 2 4 6 5 11 2zM0-9c5-5 9-4 11-2-2 4-6 5-11 2z" />}</>,
  barcos: (n) => <><path className="lago" d="M470 180c60-44 170-62 300-62h430v62z" />{lista(Math.min(7, n)).map((i) => <path key={i} className="papel" transform={`translate(${1110 - i * 74} ${134 + (i % 3) * 5}) scale(${1 - (i % 3) * 0.08})`} d="M-24 0h48L14 13h-28zM0-23L15-2h-30z" />)}</>,
  montanha: (n) => <g className="cume"><path className="serra" d="M700 180l120-62 54 20 146-112 66 58 34-16 90 70v42z" /><path className="neve" d="M1020 26l30 26-16-3-10 11-14-9-18 6z" /><path className="caminho" d="M742 164L846 136 916 114 940 92 968 76 992 54 1020 26" />
    {[[742, 164], [810, 146], [874, 127], [922, 108], [952, 84], [986, 58], [1016, 30]].map(([x, y], i) => <circle key={x} className={i < n ? 'aceso' : 'apagado'} cx={x} cy={y} r="6.500" />)}<path className="mastro" d="M1020 26V4l17 6-17 6" /></g>,
  lanternas: (n) => <>{lista(Math.min(14, n)).map((i) => { const x = 1150 - (i * 97) % 520; return <g key={i} className="lanterna" transform={`translate(${x} ${x > 1010 ? 96 + (i * 17) % 34 : 34 + (i * 37) % 84}) scale(${0.75 + (i % 3) * 0.17})`}><circle r="22" /><path d="M-9-11h18l3 20H-12z" /></g> })}</>,
}

/** Cabeçalho ilustrado de uma área, no estilo do jardim do Início. A quantidade desenhada vem dos dados. */
export function Faixa({ cena, n, titulo, sub, children }: { cena: 'jardim' | 'barcos' | 'montanha' | 'lanternas'; n: number; titulo: string; sub?: string; children?: ReactNode }) {
  const ceu: Ceu = ceuDe(new Date().getHours())
  return (
    <div className="paisagem faixa" data-ceu={ceu} data-cena={cena}>
      <svg className="cena" viewBox="0 0 1200 180" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <defs><linearGradient id="ceu-faixa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="c1" /><stop offset="0.6" className="c2" /><stop offset="1" className="c3" /></linearGradient></defs>
        <rect width="1200" height="180" fill="url(#ceu-faixa)" />
        <path className="monte1" d="M0 118c140-26 260-18 400 0s250-26 420-10 250 8 380-8v80H0z" />
        {cena === 'montanha' && CENAS[cena]!(n)}
        <path className="monte2" d="M0 142c160-18 300-6 440 4s280-18 430-8 220 8 330-6v48H0z" />
        {cena !== 'montanha' && CENAS[cena]!(n)}
        <path className="relva" d="M0 168c200-14 420 4 640-2s360-10 560-2v16H0z" />
      </svg>
      <div className="paisagem-texto"><div><h1>{titulo}</h1>{sub && <p>{sub}</p>}</div><div className="acoes">{children}</div></div>
    </div>
  )
}
