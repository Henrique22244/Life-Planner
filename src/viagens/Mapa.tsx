import { memo, useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Cidade } from '../base/tipos'
import { Icone } from '../ui/icones'
import { inverter, projetar } from './projecao'
import './viagens.css'

interface Pais { a2: string; nome: string; d: string }
export interface Marcador extends Cidade { visitada: boolean; viagemId: string }
interface Vista { x: number; y: number; w: number }

// Zona útil do mapa: sem a Antártida.
const [Y0, Y1] = [40, 700]
const PROPORCAO = (Y1 - Y0) / 1000

let guardado: Pais[] | undefined
export function useMundo(): Pais[] | undefined {
  const [paises, setPaises] = useState(guardado)
  useEffect(() => {
    if (!guardado) import('./mundo.json').then((m) => { guardado = m.default as Pais[]; setPaises(guardado) })
  }, [])
  return paises
}

const Paises = memo(({ paises, visitados }: { paises: Pais[]; visitados: string }) => {
  const s = new Set(visitados.split(','))
  return <g>{paises.map((p) => <path key={p.a2 + p.nome} data-pais={p.a2} d={p.d} className={s.has(p.a2) ? 'visitado' : ''}><title>{p.nome}</title></path>)}</g>
})

const limitar = (v: Vista): Vista => {
  const w = Math.min(1000, Math.max(12, v.w))
  return { w, x: Math.min(1000 - w, Math.max(0, v.x)), y: Math.min(Y1 - w * PROPORCAO, Math.max(Y0, v.y)) }
}

/** Mapa do mundo com zoom (roda, dois dedos ou botões) e arrastar. */
export function Mapa({ visitados, marcadores, tocar, abrir, inicial }: {
  visitados: Set<string>; marcadores: Marcador[]; tocar?: (c: Cidade) => void; abrir?: (viagemId: string) => void; inicial?: Vista
}) {
  const paises = useMundo()
  const ref = useRef<SVGSVGElement>(null)
  const [vista, setVista] = useState<Vista>(() => limitar(inicial ?? { x: 0, y: Y0, w: 1000 }))
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  const mexeu = useRef(false)

  const zoom = (f: number, cx = 0.5, cy = 0.5) => setVista((v) => {
    const w = Math.min(1000, Math.max(12, v.w * f))
    return limitar({ w, x: v.x + (v.w - w) * cx, y: v.y + (v.w - w) * PROPORCAO * cy })
  })
  useEffect(() => {
    // Ouvinte próprio: o do React é passivo e deixaria a página deslizar.
    const el = ref.current!
    const roda = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  }, [])

  function mover(e: PointerEvent<SVGSVGElement>) {
    const antes = dedos.current.get(e.pointerId)
    if (!antes) return
    const r = ref.current!.getBoundingClientRect()
    const [dx, dy] = [e.clientX - antes.x, e.clientY - antes.y]
    if (!mexeu.current && Math.hypot(dx, dy) < 5) return
    if (!mexeu.current) { mexeu.current = true; ref.current!.setPointerCapture(e.pointerId) }
    const outro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1]
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (outro) {
      const d0 = Math.hypot(antes.x - outro.x, antes.y - outro.y)
      const d1 = Math.hypot(e.clientX - outro.x, e.clientY - outro.y)
      if (d1 > 0) zoom(d0 / d1, ((e.clientX + outro.x) / 2 - r.left) / r.width, ((e.clientY + outro.y) / 2 - r.top) / r.height)
    } else setVista((v) => limitar({ ...v, x: v.x - (dx / r.width) * v.w, y: v.y - (dy / r.height) * v.w * PROPORCAO }))
  }
  const largar = (e: PointerEvent) => dedos.current.delete(e.pointerId)
  const raio = vista.w * 0.0085
  return (
    <div className="mapa">
      <svg ref={ref} viewBox={`${vista.x} ${vista.y} ${vista.w} ${vista.w * PROPORCAO}`} role="img" aria-label={`Mapa do mundo com ${visitados.size} países visitados`}
        onPointerDown={(e) => { if (!dedos.current.size) mexeu.current = false; dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }}
        onPointerMove={mover} onPointerUp={largar} onPointerCancel={largar} onPointerLeave={largar}
        onClick={(e) => {
          if (mexeu.current || !tocar) return
          const r = ref.current!.getBoundingClientRect()
          const c = inverter(vista.x + ((e.clientX - r.left) / r.width) * vista.w, vista.y + ((e.clientY - r.top) / r.height) * vista.w * PROPORCAO)
          tocar({ nome: '', pais: (e.target as Element).getAttribute('data-pais') ?? '', ...c })
        }}>
        {paises && <Paises paises={paises} visitados={[...visitados].sort().join(',')} />}
        {[...marcadores].sort((a, b) => Number(a.visitada) - Number(b.visitada)).map((m, i) => {
          const [x, y] = projetar(m.lat, m.lng)
          return <circle key={i} cx={x} cy={y} r={raio} className={m.visitada ? 'cidade visitada' : 'cidade'} strokeWidth={raio * 0.35} onClick={(e) => { if (abrir && !mexeu.current) { e.stopPropagation(); abrir(m.viagemId) } }}><title>{m.nome}</title></circle>
        })}
      </svg>
      {!paises && <p className="nota mapa-espera">A abrir o mapa…</p>}
      <div className="mapa-botoes"><button className="bt icone" aria-label="Aproximar" onClick={() => zoom(1 / 1.7)}><Icone nome="mais" /></button><button className="bt icone" aria-label="Afastar" onClick={() => zoom(1.7)}><Icone nome="menos" /></button></div>
    </div>
  )
}
