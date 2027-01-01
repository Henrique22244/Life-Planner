import { flushSync } from 'react-dom'
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { diasDoMes, deIso, hoje, MESES, nomeMes, somarDias } from '../base/datas'
import { Icone } from './icones'
import './escolha.css'

export type Opcao = string | readonly [valor: string, nome: string]
const par = (o: Opcao) => (typeof o === 'string' ? [o, o] as const : o)

/**
 * Quadro que abre junto a um campo, em vez das listas do browser. É um `popover` para ficar por cima
 * das folhas, que são `dialog`. Com `data-foco`, um elemento recebe o foco ao abrir.
 */
function Painel({ ancora, voltar = ancora, fechar, largura = 0, className = '', children }: {
  ancora: RefObject<HTMLElement | null>
  /** Quem recebe o foco ao fechar com Esc, se não for a âncora. */
  voltar?: RefObject<HTMLElement | null>; fechar: () => void; largura?: number; className?: string; children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const sair = useRef(fechar)
  sair.current = fechar
  useLayoutEffect(() => {
    const p = ref.current!
    p.showPopover()
    const colocar = () => {
      const a = ancora.current!.getBoundingClientRect()
      const alto = window.visualViewport?.height ?? innerHeight
      const ecra = document.documentElement.clientWidth
      const larg = Math.min(Math.max(a.width, largura), ecra - 16)
      const [baixo, cima] = [alto - a.bottom - 14, a.top - 14]
      p.style.width = `${larg}px`
      p.style.left = `${Math.max(8, Math.min(a.left, ecra - larg - 8))}px`
      p.style.maxHeight = ''
      const paraCima = p.offsetHeight > baixo && cima > baixo
      p.style.maxHeight = `${Math.min(400, Math.max(120, paraCima ? cima : baixo))}px`
      p.style.top = `${paraCima ? a.top - 6 - p.offsetHeight : a.bottom + 6}px`
    }
    colocar()
    const foco = p.querySelector<HTMLElement>('[data-foco]')
    foco?.focus({ preventScroll: true })
    for (const x of p.querySelectorAll('[data-atual]')) x.scrollIntoView({ block: 'nearest' })
    const mover = (e: Event) => { if (!p.contains(e.target as Node)) colocar() }
    const fora = (e: Event) => { if (!p.contains(e.target as Node) && !ancora.current?.contains(e.target as Node)) sair.current() }
    // No documento, porque o foco pode já não estar no quadro: o Esc fecha-o a ele e não à folha.
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sair.current(); voltar.current?.focus() } }
    document.addEventListener('keydown', esc, true)
    const altura = new ResizeObserver(colocar)
    altura.observe(p)
    window.addEventListener('scroll', mover, true)
    window.addEventListener('resize', colocar)
    document.addEventListener('pointerdown', fora, true)
    return () => {
      altura.disconnect()
      document.removeEventListener('keydown', esc, true)
      window.removeEventListener('scroll', mover, true)
      window.removeEventListener('resize', colocar)
      document.removeEventListener('pointerdown', fora, true)
    }
  }, [ancora, voltar, largura])
  return (
    // Dentro de um <label>, um clique no quadro não pode voltar a carregar no campo.
    <div ref={ref} popover="manual" className={`quadro ${className}`} onClick={(e) => e.preventDefault()}
      onBlur={(e) => { const para = e.relatedTarget as Node | null; if (para && !ref.current!.contains(para) && !ancora.current?.contains(para)) fechar() }}>
      {children}
    </div>
  )
}

/** Escolha de uma opção, no lugar do `select`. Com `nome`, o valor entra no formulário. */
export function Escolha({ opcoes, valor, mudar, rotulo, nome, curto, desenho, className = 'simples' }: {
  opcoes: readonly Opcao[]; valor: string; mudar: (v: string) => void; rotulo: string; nome?: string
  /** O que se vê com o quadro fechado, quando não é o nome da opção. */
  curto?: ReactNode
  /** Desenho de cada opção; com ele, o quadro passa a mosaico. */
  desenho?: (valor: string) => ReactNode; className?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const procura = useRef({ texto: '', quando: 0 })
  const [aberto, setAberto] = useState(false)
  const ops = opcoes.map(par)
  const atual = ops.find(([v]) => v === valor) ?? ops[0]
  const escolher = (v: string) => { setAberto(false); ref.current!.focus(); if (v !== valor) mudar(v) }
  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    const bts = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]')]
    const i = bts.indexOf(document.activeElement as HTMLElement)
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    let para = passo ? Math.max(0, Math.min(bts.length - 1, i + passo)) : e.key === 'Home' ? 0 : e.key === 'End' ? bts.length - 1 : -1
    if (para < 0 && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
      const p = procura.current
      p.texto = (e.timeStamp - p.quando < 700 ? p.texto : '') + e.key
      p.quando = e.timeStamp
      para = ops.findIndex(([, n]) => n.localeCompare(p.texto, 'pt', { sensitivity: 'base' }) === 0 || n.slice(0, p.texto.length).localeCompare(p.texto, 'pt', { sensitivity: 'base' }) === 0)
    }
    if (para >= 0) { e.preventDefault(); bts[para]!.focus() }
  }
  return (
    <>
      <button ref={ref} type="button" className={`escolha ${className}`} role="combobox" aria-haspopup="listbox" aria-expanded={aberto} aria-label={`${rotulo}: ${atual?.[1] ?? ''}`}
        onClick={() => setAberto(!aberto)} onKeyDown={(e) => { if (!aberto && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setAberto(true) } }}>
        {curto ?? <>{atual && desenho?.(atual[0])}<span className="corta">{atual?.[1]}</span><Icone nome="direita" tamanho={16} /></>}
      </button>
      {nome && <input type="hidden" name={nome} value={atual?.[0] ?? ''} />}
      {aberto && <Painel ancora={ref} fechar={() => setAberto(false)} largura={desenho ? 300 : 168}>
        <div className={desenho ? 'opcoes-mosaico' : 'opcoes-lista'} role="listbox" aria-label={rotulo} onKeyDown={teclas}>
          {ops.map(([v, n]) => {
            const este = v === atual?.[0]
            return <button key={v} type="button" role="option" tabIndex={-1} aria-selected={este} data-foco={este || undefined} data-atual={este || undefined} onClick={() => escolher(v)}>{desenho?.(v)}<span>{n}</span>{!desenho && este && <Icone nome="visto" tamanho={16} />}</button>
          })}
        </div>
      </Painel>}
    </>
  )
}

/** Texto livre com sugestões por baixo, no lugar do `datalist`. */
export function ComSugestoes({ sugestoes, inicial, rotulo, ...campo }: { sugestoes: readonly string[]; inicial: string; rotulo: string; name: string; required?: boolean; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [texto, setTexto] = useState(inicial)
  const [aberto, setAberto] = useState(false)
  const [marcada, setMarcada] = useState(-1)
  const simples = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  // Com uma sugestão já escolhida mostram-se todas, para se poder trocar.
  const achadas = sugestoes.includes(texto) ? sugestoes : sugestoes.filter((s) => simples(s).includes(simples(texto.trim())))
  const visivel = aberto && achadas.length > 0
  const fechar = () => { setAberto(false); setMarcada(-1) }
  const escolher = (s: string) => { setTexto(s); fechar() }
  const id = `s-${campo.name}`
  return (
    <>
      <input {...campo} ref={ref} type="text" autoComplete="off" value={texto} role="combobox" aria-expanded={visivel} aria-controls={id} aria-autocomplete="list" aria-activedescendant={visivel && marcada >= 0 ? `${id}-${marcada}` : undefined}
        onChange={(e) => { setTexto(e.target.value); setAberto(true); setMarcada(-1) }} onClick={() => setAberto(true)} onBlur={fechar}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (!visivel) return setAberto(true)
            const n = achadas.length
            setMarcada(e.key === 'ArrowDown' ? (marcada + 1) % n : (Math.max(marcada, 0) - 1 + n) % n)
          } else if (e.key === 'Enter' && visivel && marcada >= 0) { e.preventDefault(); escolher(achadas[marcada]!) }
        }} />
      {visivel && <Painel ancora={ref} fechar={fechar}>
        {/* O foco fica no campo: carregar numa sugestão não o pode tirar de lá. */}
        <div className="opcoes-lista" id={id} role="listbox" aria-label={rotulo} onPointerDown={(e) => { if (e.pointerType === 'mouse') e.preventDefault() }} onMouseDown={(e) => e.preventDefault()}>
          {achadas.map((s, i) => <button key={s} ref={(b) => { if (i === marcada) b?.scrollIntoView({ block: 'nearest' }) }} id={`${id}-${i}`} type="button" role="option" tabIndex={-1} aria-selected={s === texto} data-marcada={i === marcada || undefined} onClick={() => escolher(s)}><span>{s}</span>{s === texto && <Icone nome="visto" tamanho={16} />}</button>)}
        </div>
      </Painel>}
    </>
  )
}

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
function Calendario({ valor, escolher, limpar }: { valor: string; escolher: (d: string) => void; limpar?: () => void }) {
  const dia = hoje()
  const [mes, setMes] = useState((valor || dia).slice(0, 7))
  const [anos, setAnos] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const dias = diasDoMes(mes)
  const ano = Number(mes.slice(0, 4))
  const foco = dias.includes(valor) ? valor : dias.includes(dia) ? dia : dias[0]!
  useLayoutEffect(() => { if (anos) caixa.current!.querySelector('[data-atual]')?.scrollIntoView({ block: 'center' }) }, [anos])
  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    const d = (document.activeElement as HTMLElement).dataset.dia
    if (!passo || !d) return
    e.preventDefault()
    const para = somarDias(d, passo)
    const grelha = e.currentTarget
    const focar = () => grelha.querySelector<HTMLElement>(`[data-dia="${para}"]`)?.focus()
    if (para.startsWith(mes)) return focar()
    flushSync(() => setMes(para.slice(0, 7)))
    focar()
  }
  return (
    <div className="calendario" ref={caixa}>
      <div className="cal-topo">
        <button type="button" aria-label="Mês anterior" onClick={() => setMes(somarDias(`${mes}-01`, -1).slice(0, 7))}><Icone nome="esquerda" tamanho={18} /></button>
        <button type="button" className="cal-mes" aria-expanded={anos} aria-label={`${nomeMes(mes)}, mudar mês ou ano`} onClick={() => setAnos(!anos)}>{nomeMes(mes)}</button>
        <button type="button" aria-label="Mês seguinte" onClick={() => setMes(somarDias(`${mes}-28`, 5).slice(0, 7))}><Icone nome="direita" tamanho={18} /></button>
      </div>
      {anos ? <>
        <div className="cal-meses">{MESES.map((m, i) => { const x = `${mes.slice(0, 5)}${String(i + 1).padStart(2, '0')}`; return <button key={m} type="button" aria-pressed={x === mes} onClick={() => { setMes(x); setAnos(false); caixa.current!.querySelector<HTMLElement>('.cal-mes')!.focus() }}>{m}</button> })}</div>
        <div className="cal-anos">{Array.from({ length: 121 }, (_, i) => Number(dia.slice(0, 4)) - 100 + i).map((a) => <button key={a} type="button" aria-pressed={a === ano} data-atual={a === ano || undefined} onClick={() => setMes(`${a}${mes.slice(4)}`)}>{a}</button>)}</div>
      </> : <div className="cal-dias" onKeyDown={teclas}>
        {DIAS.map((d, i) => <span key={i} aria-hidden="true">{d}</span>)}
        {dias.map((d, i) => <button key={d} type="button" data-dia={d} data-foco={d === foco || undefined} tabIndex={d === foco ? 0 : -1} aria-pressed={d === valor} aria-current={d === dia ? 'date' : undefined}
          style={i ? undefined : { gridColumnStart: ((deIso(d).getDay() + 6) % 7) + 1 }} onClick={() => escolher(d)}>{i + 1}</button>)}
      </div>}
      <div className="cal-fim"><button type="button" onClick={() => escolher(dia)}>Hoje</button>{limpar && <button type="button" onClick={limpar}>Limpar</button>}</div>
    </div>
  )
}

const p2 = (n: number) => String(n).padStart(2, '0')
function Horas({ valor, mudar, fechar }: { valor: string; mudar: (h: string) => void; fechar: () => void }) {
  const [h = '', m = ''] = valor.split(':')
  const coluna = (nome: string, n: number, atual: string, por: (x: string) => void) => (
    <div role="group" aria-label={nome}><span>{nome}</span><div>{Array.from({ length: n }, (_, i) => p2(i)).map((x) => <button key={x} type="button" aria-pressed={x === atual} data-atual={x === atual || undefined} data-foco={(n === 24 && x === (atual || '00')) || undefined} onClick={() => por(x)}>{x}</button>)}</div></div>
  )
  return <div className="horas">{coluna('Hora', 24, h, (x) => mudar(`${x}:${m || '00'}`))}{coluna('Minutos', 60, m, (x) => { mudar(`${h || '00'}:${x}`); fechar() })}</div>
}

/** Dia ou hora: escreve-se no campo ou escolhe-se no quadro. Com o dedo, o campo todo abre o quadro. */
export function CampoTempo({ tipo, inicial, rotulo, ...campo }: { tipo: 'date' | 'time'; inicial: string; rotulo: string; name: string; required?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const caixa = useRef<HTMLSpanElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState<string | null>(null)
  const fechar = () => { setAberto(null); botao.current!.focus() }
  const por = (v: string) => { ref.current!.value = v; setAberto(v) }
  return (
    <span ref={caixa} className="campo-tempo">
      <input {...campo} ref={ref} type={tipo} defaultValue={inicial} onClick={(e) => e.preventDefault()} />
      <button ref={botao} type="button" aria-haspopup="dialog" aria-expanded={aberto !== null} aria-label={`Escolher ${rotulo}`} onClick={() => setAberto(aberto === null ? ref.current!.value : null)}><Icone nome={tipo === 'date' ? 'planeador' : 'relogio'} tamanho={18} /></button>
      {aberto !== null && <Painel ancora={caixa} voltar={botao} fechar={() => setAberto(null)} largura={tipo === 'date' ? 308 : 200}>
        {tipo === 'date'
          ? <Calendario valor={aberto} escolher={(d) => { por(d); fechar() }} limpar={campo.required ? undefined : () => { por(''); fechar() }} />
          : <Horas valor={aberto} mudar={por} fechar={fechar} />}
      </Painel>}
    </span>
  )
}

/** Amostras para os quadros de cores. */
export const amostra = (cor: string) => <i className="amostra" data-cor={cor || undefined} aria-hidden="true" />
