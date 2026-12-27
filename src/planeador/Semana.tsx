import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { dataCurta, diasDaSemana, diaSemana, hoje, somarDias } from '../base/datas'
import { db } from '../base/db'
import type { Bloco } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, useVivos } from '../ui/ui'
import { EditarBloco } from './Dia'
import './semana.css'

const [DE, ATE] = [6, 24]
const ALTURA = 46
const horas = (h: string) => Number(h.slice(0, 2)) + Number(h.slice(3)) / 60
const texto = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`

/** Põe lado a lado os blocos que se sobrepõem. */
function colunas(blocos: Bloco[]): { b: Bloco; col: number; de: number }[] {
  const saida: { b: Bloco; col: number; de: number }[] = []
  let grupo: typeof saida = []
  let fim = ''
  for (const b of [...blocos].sort((x, y) => x.inicio.localeCompare(y.inicio))) {
    if (b.inicio >= fim) { grupo = []; fim = '' }
    const ocupadas = grupo.filter((g) => g.b.fim > b.inicio).map((g) => g.col)
    let col = 0
    while (ocupadas.includes(col)) col++
    const item = { b, col, de: 1 }
    grupo.push(item)
    saida.push(item)
    if (b.fim > fim) fim = b.fim
    const n = Math.max(...grupo.map((g) => g.col)) + 1
    for (const g of grupo) g.de = n
  }
  return saida
}

export function Semana({ data, mudar }: { data: string; mudar: (d: string) => void }) {
  const dias = diasDaSemana(data)
  const blocos = useLiveQuery(() => db.blocos.where('data').between(dias[0]!, dias[6]!, true, true).filter((b) => !b.deletedAt).toArray(), [dias[0]]) ?? []
  const tarefas = useVivos('tarefas')
  const [editar, setEditar] = useState<(Partial<Bloco> & { data: string }) | null>(null)
  return (
    <>
      <Cabeca titulo={`${dataCurta(dias[0]!)} a ${dataCurta(dias[6]!)}`} sub="Toca numa hora livre para criar um bloco.">
        <button className="bt icone" aria-label="Semana anterior" onClick={() => mudar(somarDias(data, -7))}><Icone nome="esquerda" /></button>
        <button className="bt" onClick={() => mudar(hoje())}>Esta semana</button>
        <button className="bt icone" aria-label="Semana seguinte" onClick={() => mudar(somarDias(data, 7))}><Icone nome="direita" /></button>
      </Cabeca>
      <div className="semana cartao" tabIndex={0} aria-label="Semana por horas">
        <div className="semana-grelha">
          <div />
          {dias.map((d) => (
            <div key={d} className={`semana-dia ${d === hoje() ? 'hoje' : ''}`}>
              <span>{diaSemana(d)}</span><strong>{Number(d.slice(8))}</strong>
              {tarefas.filter((t) => t.prazo === d && t.estado !== 'Feita').slice(0, 3).map((t) => <a key={t.id} href="#/planeador/tarefas" className="etiqueta corta" title={t.titulo}>{t.titulo}</a>)}
            </div>
          ))}
          <div className="semana-horas" style={{ height: (ATE - DE) * ALTURA }}>{Array.from({ length: ATE - DE }, (_, i) => <span key={i} style={{ top: i * ALTURA }}>{DE + i}h</span>)}</div>
          {dias.map((d) => (
            <div key={d} className={`semana-coluna ${d === hoje() ? 'hoje' : ''}`} style={{ height: (ATE - DE) * ALTURA, backgroundSize: `100% ${ALTURA}px` }}
              onClick={(e) => {
                if (e.target !== e.currentTarget) return
                const h = DE + Math.floor(((e.clientY - e.currentTarget.getBoundingClientRect().top) / ALTURA) * 2) / 2
                setEditar({ data: d, inicio: texto(h), fim: h + 1.5 >= 24 ? '23:59' : texto(h + 1.5) })
              }}>
              {colunas(blocos.filter((b) => b.data === d)).map(({ b, col, de }) => {
                const topo = Math.max(horas(b.inicio), DE)
                return (
                  <button key={b.id} className="semana-bloco" data-tipo={b.tipo} onClick={() => setEditar(b)}
                    style={{ top: (topo - DE) * ALTURA + 1, height: Math.max(20, (horas(b.fim) - topo) * ALTURA - 2), left: `${(col / de) * 100}%`, width: `calc(${100 / de}% - 3px)` }}>
                    <strong>{b.titulo}</strong><span>{b.inicio}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      {editar && <EditarBloco bloco={editar} fechar={() => setEditar(null)} />}
    </>
  )
}
