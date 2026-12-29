import { useRef, useState, type PointerEvent } from 'react'
import { guardarDiario } from '../base/db'
import { chaveDe } from '../saude/regrasHabitos'
import type { ItemHabito } from '../saude/useHabitos'
import { Icone } from '../ui/icones'
import { avisar, Cartao } from '../ui/ui'

function Deslizar({ rotulo, concluir }: { rotulo: string; concluir: () => void }) {
  const calha = useRef<HTMLDivElement>(null)
  const [x, setX] = useState(0)
  const pega = useRef<{ de: number } | null>(null)
  const curso = () => calha.current!.clientWidth - 56
  const mover = (e: PointerEvent) => { if (pega.current) setX(Math.max(0, Math.min(curso(), e.clientX - pega.current.de))) }
  const largar = () => {
    if (!pega.current) return
    pega.current = null
    if (x > curso() * 0.85) concluir()
    setX(0)
  }
  return (
    <div className="deslizar" ref={calha}>
      <span aria-hidden="true">Desliza para concluir</span>
      <button aria-label={rotulo} style={{ transform: `translateX(${x}px)`, transition: x ? 'none' : undefined }}
        onPointerDown={(e) => { pega.current = { de: e.clientX - x }; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={mover} onPointerUp={largar} onPointerCancel={() => { pega.current = null; setX(0) }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); concluir() } }}><Icone nome="direita" /></button>
    </div>
  )
}

/** Uma coisa de cada vez: o próximo hábito por fazer. */
export function ASeguir({ itens, data }: { itens: ItemHabito[]; data: string }) {
  const x = itens.find((i) => !i.h.evitar && !i.h.ligacao && !i.feito && !i.livre)
  if (!x) return null
  return (
    <Cartao titulo="A seguir" icone={x.icone}>
      <div data-cor={x.cor}>
        <p className="valor">{x.h.nome}</p>
        <p className="nota" style={{ margin: '4px 0 14px' }}>{x.h.cada ? `De ${x.h.cada.dias} em ${x.h.cada.dias} dias` : `${x.naSemana} de ${x.h.metaSemana} esta semana`}</p>
        <Deslizar key={x.h.id} rotulo={`Concluir: ${x.h.nome}`} concluir={() => { guardarDiario(data, chaveDe(x.h), { numero: x.h.alvo || 1 }); avisar(`${x.h.nome}: feito`) }} />
      </div>
    </Cartao>
  )
}
