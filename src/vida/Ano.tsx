import { useMemo } from 'react'
import { diasDoMes, diasEntre, hoje, MESES, mesesDoAno } from '../base/datas'
import { useHistorico } from '../base/historico'
import { useMetas } from '../base/metas'
import { pontosPorDia } from '../inicio/pontos'
import { areasDe } from '../planeador/Objetivos'
import { useFontes } from '../planeador/useFontes'
import { MapaAnual } from '../saude/MapaAnual'
import { useDiasTreino } from '../saude/useHabitos'
import { Anel, Cabeca, Cartao, useVivos, Vazio } from '../ui/ui'
import './vida.css'

/** Pontos de cada dia passado (o de hoje conta-se à parte, com as tarefas). */
export function usePontos(): Map<string, number> {
  const { antes } = useHistorico()
  const habitos = useVivos('habitos')
  const treinos = useDiasTreino()
  const { copos, sono } = useMetas()
  return useMemo(() => pontosPorDia(antes, habitos, { copos, sono }, treinos), [antes, habitos, treinos, copos, sono])
}

/** O ano numa faixa: uma barra por dia, tão alta como os pontos desse dia. */
export function FaixaAno({ pontos, hojeP }: { pontos: Map<string, number>; hojeP?: number }) {
  const dia = hoje()
  const ano = Number(dia.slice(0, 4))
  const dias = mesesDoAno(ano).flatMap(diasDoMes)
  const i = dias.indexOf(dia)
  const barra = (d: string, x: number) => { const p = d === dia ? hojeP ?? 0 : pontos.get(d) ?? 0; return p ? `M${x * 3 + 1} 60v-${Math.max(3, p * 0.56).toFixed(1)}` : '' }
  const resto = diasEntre(dia, `${ano}-12-31`)
  return (
    <div className="faixa-ano">
      <p><strong>{ano}</strong> {resto === 0 ? 'último dia' : resto === 1 ? 'falta 1 dia' : `faltam ${resto} dias`}</p>
      <svg viewBox={`0 0 ${dias.length * 3} 74`} preserveAspectRatio="none" role="img" aria-label={`Pontos por dia em ${ano}`}>
        <path className="vazios" d={dias.map((_, x) => `M${x * 3 + 1} 60v-1.5`).join('')} /><path className="cheios" d={dias.slice(0, i).map(barra).join('')} /><path className="agora" d={barra(dia, i) || `M${i * 3 + 1} 60v-3`} />
      </svg>
      <div className="faixa-meses" aria-hidden="true">{MESES.map((m) => <span key={m}>{m}</span>)}</div>
    </div>
  )
}

export function Ano() {
  const objetivos = useVivos('objetivos').filter((o) => o.trimestre === 0)
  const fontes = useFontes()
  const pontos = usePontos()
  const ano = hoje().slice(0, 4)
  const doAno = [...pontos].filter(([d]) => d.startsWith(ano)).map(([, p]) => p)
  return (
    <>
      <Cabeca titulo="O meu ano" sub={doAno.length ? `Média de ${Math.round(doAno.reduce((s, x) => s + x, 0) / doAno.length)} pontos em ${doAno.length} ${doAno.length === 1 ? 'dia' : 'dias'}` : undefined} />
      <div className="grelha"><Cartao><FaixaAno pontos={pontos} /></Cartao><Cartao titulo="Consistência"><MapaAnual /></Cartao>
        <Cartao titulo="Para onde vou" lado={<a className="nota" href="#/planeador/objetivos">Objetivos</a>}>{objetivos.length ? <div className="aneis">{areasDe(objetivos, fontes).map((a) => <a key={a.area} href="#/planeador/objetivos"><Anel valor={a.media} rotulo={`${a.area}: ${Math.round(a.media * 100)} %`} /><span>{a.area}</span></a>)}</div> : <Vazio texto="Ainda sem objetivos." />}</Cartao>
      </div>
    </>
  )
}
