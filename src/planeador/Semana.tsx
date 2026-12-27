import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { dataCurta, diasDaSemana, diaSemana, hoje, somarDias } from '../base/datas'
import { alterar, db } from '../base/db'
import type { Bloco } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, useVivos } from '../ui/ui'
import { horaTexto, intervalo, PASSO } from './arrastar'
import { EditarBloco } from './Dia'
import './semana.css'

const [DE, ATE] = [6, 24]
const ALTURA = 46
const horas = (h: string) => Number(h.slice(0, 2)) + Number(h.slice(3)) / 60
const TOQUE_LONGO = 300

/** Arrasto em curso: `a` é onde começou, `b` onde está. Com `id`, está a mudar a duração de um bloco. */
interface Arrasto { dia: string; a: number; b: number; id?: string }

/** Hora sob o ponteiro, aos quartos de hora. `coluna` é o elemento de um dia. */
function horaEm(clientY: number, coluna: Element, arredondar = Math.round): number {
  const h = DE + (clientY - coluna.getBoundingClientRect().top) / ALTURA
  return Math.min(ATE, Math.max(DE, arredondar(h / PASSO) * PASSO))
}

function useArrasto(criar: (dia: string, a: number, b: number) => void) {
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const atual = useRef<Arrasto | null>(null)
  const inicio = useRef<{ y: number; x: number; espera?: number } | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const mudar = (a: Arrasto | null) => { atual.current = a; setArrasto(a) }
  const largar = () => { window.clearTimeout(inicio.current?.espera); inicio.current = null; mudar(null) }

  // No iPhone, enquanto se arrasta um bloco o ecrã não pode deslizar.
  useEffect(() => {
    const el = caixa.current!
    const travar = (e: TouchEvent) => { if (atual.current) e.preventDefault() }
    el.addEventListener('touchmove', travar, { passive: false })
    return () => { el.removeEventListener('touchmove', travar); window.clearTimeout(inicio.current?.espera) }
  }, [])

  const coluna = (dia: string) => ({
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (e.target !== e.currentTarget || e.button !== 0) return
      const el = e.currentTarget
      const h = horaEm(e.clientY, el, Math.floor)
      const comecar = () => { el.setPointerCapture(e.pointerId); mudar({ dia, a: h, b: h }) }
      inicio.current = { x: e.clientX, y: e.clientY }
      // Com o dedo, só depois de um instante: antes disso é para deslizar o ecrã.
      if (e.pointerType === 'touch') inicio.current.espera = window.setTimeout(comecar, TOQUE_LONGO)
      else comecar()
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const i = inicio.current
      const a = atual.current
      if (!a) {
        if (i?.espera && Math.hypot(e.clientX - i.x, e.clientY - i.y) > 8) largar()
        return
      }
      if (!a.id && i && Math.abs(e.clientY - i.y) < 5 && a.a === a.b) return
      const b = horaEm(e.clientY, e.currentTarget)
      mudar({ ...a, b: a.id ? Math.max(a.a + PASSO, b) : b })
    },
    onPointerUp(e: PointerEvent<HTMLDivElement>) {
      const a = atual.current
      if (a?.id) alterar('blocos', a.id, { fim: horaTexto(a.b) })
      else if (a) criar(a.dia, a.a, a.b)
      // Toque curto com o dedo: bloco com a duração normal.
      else if (inicio.current) {
        const h = horaEm(e.clientY, e.currentTarget, Math.floor)
        criar(dia, h, h)
      }
      largar()
    },
    onPointerCancel: largar,
  })

  /** Margem de baixo de um bloco. */
  const margem = (b: Bloco) => ({
    onPointerDown(e: PointerEvent<HTMLSpanElement>) {
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      inicio.current = { x: e.clientX, y: e.clientY }
      mudar({ dia: b.data, a: horas(b.inicio), b: horas(b.fim), id: b.id })
    },
    onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
  })
  return { arrasto, caixa, coluna, margem }
}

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
  const { arrasto, caixa, coluna, margem } = useArrasto((data, a, b) => {
    const [de, ate] = intervalo(a, b)
    setEditar({ data, inicio: horaTexto(de), fim: horaTexto(ate) })
  })
  return (
    <>
      <Cabeca titulo={`${dataCurta(dias[0]!)} a ${dataCurta(dias[6]!)}`}>
        <button className="bt icone" aria-label="Semana anterior" onClick={() => mudar(somarDias(data, -7))}><Icone nome="esquerda" /></button>
        <button className="bt" onClick={() => mudar(hoje())}>Esta semana</button>
        <button className="bt icone" aria-label="Semana seguinte" onClick={() => mudar(somarDias(data, 7))}><Icone nome="direita" /></button>
      </Cabeca>
      <div className="semana cartao" ref={caixa} tabIndex={0} aria-label="Semana por horas">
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
              {...coluna(d)}>
              {arrasto && !arrasto.id && arrasto.dia === d && arrasto.a !== arrasto.b && (() => {
                const [de, ate] = intervalo(arrasto.a, arrasto.b)
                return <div className="semana-selecao" style={{ top: (de - DE) * ALTURA, height: (ate - de) * ALTURA }}>{horaTexto(de)} – {horaTexto(ate)}</div>
              })()}
              {colunas(blocos.filter((b) => b.data === d)).map(({ b, col, de }) => {
                const topo = Math.max(horas(b.inicio), DE)
                const fim = arrasto?.id === b.id ? arrasto.b : horas(b.fim)
                return (
                  <button key={b.id} className="semana-bloco" data-tipo={b.tipo} onClick={() => setEditar(b)}
                    style={{ top: (topo - DE) * ALTURA + 1, height: Math.max(20, (fim - topo) * ALTURA - 2), left: `${(col / de) * 100}%`, width: `calc(${100 / de}% - 3px)` }}>
                    <strong>{b.titulo}</strong><span>{b.inicio} – {arrasto?.id === b.id ? horaTexto(arrasto.b) : b.fim}</span>
                    <span className="semana-margem" aria-hidden="true" {...margem(b)} />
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
