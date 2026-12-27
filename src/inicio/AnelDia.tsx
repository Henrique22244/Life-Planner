import { useState, type CSSProperties } from 'react'
import { Icone, type NomeIcone } from '../ui/icones'
import type { Cor } from '../ui/Planta'
import { Barra, Cartao, useSuave } from '../ui/ui'
import type { Parte } from './dia'

const ASPETO: Record<string, [NomeIcone, Cor]> = { Tarefas: ['lista', 'menta'], Hábitos: ['flor', 'rosa'], Água: ['gota', 'azul'], Sono: ['lua', 'lilas'], Treino: ['haltere', 'terra'] }
const R = 62
/** Espaço entre fatias, em percentagem da volta, já com as pontas redondas. */
const FOLGA = 4.6

/** Uma fatia igual por parte, porque todas pesam o mesmo nos pontos. */
function Fatias({ partes, ativa }: { partes: Parte[]; ativa: string }) {
  const fatia = 100 / partes.length
  const util = partes.length > 1 ? fatia - FOLGA : 100
  return (
    <svg viewBox="0 0 140 140" aria-hidden="true">{partes.map((p, i) => {
      const comum = { cx: 70, cy: 70, r: R, pathLength: 100, transform: `rotate(${(i * fatia + FOLGA / 2) * 3.6 - 90} 70 70)` }
      return (
        <g key={p.nome} data-cor={ASPETO[p.nome]![1]} className={ativa && ativa !== p.nome ? 'apagada' : ''} style={{ '--i': i } as CSSProperties}>
          <circle {...comum} className="calha" strokeDasharray={`${util} 100`} />
          {p.feito > 0 && <circle {...comum} className="fatia" style={{ strokeDasharray: `${util * Math.min(1, p.feito / p.total)} 100` }} />}
        </g>
      )
    })}</svg>
  )
}

export function AnelDia({ partes, pontos, conselho }: { partes: Parte[]; pontos: number; conselho: { com: number; sem: number } | null }) {
  const n = Math.round(useSuave(pontos))
  const [ativa, setAtiva] = useState('')
  const vista = partes.find((p) => p.nome === ativa)
  return (
    <Cartao className="protagonista" titulo="O teu dia" area="planeador">
      <div className="dia-anel" data-completo={pontos >= 100 || undefined}>
        <div className="fatias" role="img" aria-label={`${pontos} pontos em 100`}>
          <Fatias partes={partes} ativa={vista ? ativa : ''} />
          <div key={vista?.nome ?? ''} className="sobe"><strong>{vista ? `${vista.feito}/${vista.total}` : n}</strong><small>{vista ? vista.nome : pontos >= 100 ? 'dia completo' : 'de 100'}</small></div>
        </div>
        <ul onPointerLeave={() => setAtiva('')}>{partes.map((x) => {
          const [icone, cor] = ASPETO[x.nome]!
          const feita = x.feito >= x.total
          return (
            <li key={x.nome} data-cor={cor} data-feita={feita || undefined} onPointerEnter={() => setAtiva(x.nome)}>
              <span className="dia-icone"><Icone key={String(feita)} nome={feita ? 'visto' : icone} tamanho={17} /></span>
              <div><div className="linha entre"><span>{x.nome}</span><span className="nota numero">{x.feito} de {x.total}</span></div><Barra valor={x.feito / x.total} cor="var(--flor)" /></div>
            </li>
          )
        })}</ul>
      </div>
      {conselho && conselho.com > conselho.sem && <p className="conselho">Quando dormes o que precisas cumpres {conselho.com} % dos hábitos. Nos outros dias, {conselho.sem} %.</p>}
    </Cartao>
  )
}
