import { useEffect, useRef, useState } from 'react'
import { Anel, Barra, Cartao } from '../ui/ui'
import type { Parte } from './dia'

/** Número que sobe até ao valor em vez de saltar. */
function useContagem(alvo: number): number {
  const [n, setN] = useState(alvo)
  const atual = useRef(alvo)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { atual.current = alvo; return setN(alvo) }
    const de = atual.current
    const inicio = performance.now()
    let q = 0
    const passo = (t: number) => {
      const f = Math.min(1, Math.max(0, (t - inicio) / 600))
      atual.current = Math.round(de + (alvo - de) * (1 - (1 - f) ** 3))
      setN(atual.current)
      if (f < 1) q = requestAnimationFrame(passo)
    }
    if (de !== alvo) q = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(q)
  }, [alvo])
  return n
}

export function AnelDia({ partes, pontos, conselho }: { partes: Parte[]; pontos: number; conselho: { com: number; sem: number } | null }) {
  const n = useContagem(pontos)
  return (
    <Cartao titulo="O teu dia" icone="alvo" area="planeador">
      <div className="dia-anel">
        <Anel valor={pontos / 100} tamanho={132} grossura={13} cor="var(--ouro)" rotulo={`${pontos} pontos em 100`}><strong>{n}</strong></Anel>
        <ul>{partes.map((x) => (
          <li key={x.nome}><div className="linha entre"><span>{x.nome}</span><span className="nota numero">{x.feito} de {x.total}</span></div><Barra valor={x.feito / x.total} cor="var(--ouro)" /></li>
        ))}</ul>
      </div>
      {conselho && conselho.com > conselho.sem && <p className="conselho">Quando dormes o que precisas cumpres {conselho.com} % dos hábitos. Nos outros dias, {conselho.sem} %.</p>}
    </Cartao>
  )
}
