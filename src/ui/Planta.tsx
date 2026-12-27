import { memo } from 'react'

export const CORES = ['azul', 'terra', 'lilas', 'verde', 'sol', 'rosa', 'menta', 'ameixa'] as const
export type Cor = (typeof CORES)[number]

const petalas = (n: number, rx: number, ry: number, r: number) => Array.from({ length: n }, (_, i) => <ellipse key={i} cx="20" cy={16 - r} rx={rx} ry={ry} transform={`rotate(${(360 / n) * i} 20 16)`} />)
const espiga = (n: number) => Array.from({ length: n }, (_, i) => <ellipse key={i} cx={20 + (i % 2 ? 2.6 : -2.6) * (0.35 + i / n)} cy={5 + i * 3.4} rx={2 + i * 0.32} ry="2.5" />)
const FLOR: Record<Cor, React.ReactNode> = {
  azul: <>{petalas(5, 4.6, 5.4, 6)}<circle className="miolo" cx="20" cy="16" r="3.2" /></>,
  terra: <>{petalas(11, 2.3, 6.6, 7)}<circle className="miolo" cx="20" cy="16" r="4.2" /></>,
  lilas: espiga(8),
  verde: <>{petalas(6, 3.2, 5.6, 6)}<circle className="miolo" cx="20" cy="16" r="2.8" /></>,
  sol: <>{petalas(14, 1.9, 7, 8)}<circle className="miolo escuro" cx="20" cy="16" r="5.4" /></>,
  rosa: <path d="M11 9c1 3 3 1 4.500-3 2 3 2.500 4 4.500 0 2 4 2.500 3 4.500 0 1.500 4 3.500 6 4.500 3 2 8-2 15-9 15S9 17 11 9z" />,
  menta: espiga(7),
  ameixa: <>{petalas(8, 3.4, 6.6, 7)}{petalas(8, 2.2, 4, 3.5)}<circle className="miolo" cx="20" cy="16" r="2.4" /></>,
}

/** Uma planta por hábito: rebento, botão ou flor aberta. */
export const Planta = memo(function Planta({ cor, fase }: { cor: Cor; fase: 0 | 1 | 2 }) {
  const topo = fase === 2 ? 20 : fase === 1 ? 32 : 44
  return (
    <svg className="planta" data-cor={cor} viewBox="0 0 40 64" aria-hidden="true">
      <path className="caule" d={`M20 64C19 54 21 ${topo + 12} 20 ${topo}`} />
      <path className="folha" d={`M20 ${fase ? 54 : 58}c-4-7-10-7-12-5 2 5 7 7 12 5zM20 ${fase ? 49 : 55}c4-7 10-7 12-5-2 5-7 7-12 5z`} />
      {fase === 2 ? <g className="flor">{FLOR[cor]}</g> : <path className="botao" d={`M20 ${topo + 3}c-4-2-4-7 0-10 4 3 4 8 0 10z`} />}
    </svg>
  )
})

/** Só a flor, para a grinalda. */
export const Flor = ({ cor }: { cor: Cor }) => <svg className="planta" data-cor={cor} viewBox="4 0 32 32" aria-hidden="true"><g className="flor">{FLOR[cor]}</g></svg>
