import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { vivos, type NomeTabela, type Tabelas } from '../base/db'
import { lerNumero } from '../base/numeros'
import { Icone, type NomeIcone } from './icones'

/* Navegação por #/area/seccao: funciona offline e no GitHub Pages sem servidor. */
const ouvirHash = (f: () => void) => {
  window.addEventListener('hashchange', f)
  return () => window.removeEventListener('hashchange', f)
}
export const useRota = () => useSyncExternalStore(ouvirHash, () => location.hash.replace(/^#\/?/, '')).split('/').map(decodeURIComponent)
export const ir = (caminho: string) => { location.hash = `#/${caminho}` }

const NADA: never[] = []
export function useVivos<N extends NomeTabela>(tabela: N): Tabelas[N][] {
  return useLiveQuery(() => vivos(tabela), [tabela]) ?? NADA
}

export function useAgora(ativo: boolean, ms = 1000): number {
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => {
    if (!ativo) return
    setAgora(Date.now())
    const t = setInterval(() => setAgora(Date.now()), ms)
    return () => clearInterval(t)
  }, [ativo, ms])
  return agora
}

/** Valor que desliza até ao alvo em vez de saltar. Com `direto`, acompanha-o sem atraso (ao arrastar). */
export function useSuave(alvo: number, direto = false): number {
  const [n, setN] = useState(alvo)
  const atual = useRef(alvo)
  useEffect(() => {
    if (direto || matchMedia('(prefers-reduced-motion: reduce)').matches) { atual.current = alvo; return setN(alvo) }
    const de = atual.current
    const inicio = performance.now()
    let q = 0
    const passo = (t: number) => {
      const f = Math.min(1, Math.max(0, (t - inicio) / 600))
      atual.current = de + (alvo - de) * (1 - (1 - f) ** 3)
      setN(atual.current)
      if (f < 1) q = requestAnimationFrame(passo)
    }
    if (de !== alvo) q = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(q)
  }, [alvo, direto])
  return direto ? alvo : n
}

export function Cartao({ titulo, icone, lado, para, className = '', area, children }: {
  titulo?: string; icone?: NomeIcone; lado?: ReactNode; para?: string; className?: string; area?: string; children: ReactNode
}) {
  const dentro = (
    <>
      {titulo && <header><h2>{icone && <Icone nome={icone} />}{titulo}</h2>{lado}</header>}
      {children}
    </>
  )
  return para
    ? <a className={`cartao ${className}`} href={`#/${para}`} data-area={area}>{dentro}</a>
    : <section className={`cartao ${className}`} data-area={area}>{dentro}</section>
}

export const Cabeca = ({ titulo, sub, children }: { titulo: string; sub?: string; children?: ReactNode }) => (
  <div className="cabeca"><div><h1>{titulo}</h1>{sub && <p className="sub">{sub}</p>}</div><div className="acoes">{children}</div></div>
)

export function Anel({ valor, tamanho = 64, grossura = 7, cor = 'var(--cor)', children, rotulo }: {
  valor: number; tamanho?: number; grossura?: number; cor?: string; children?: ReactNode; rotulo?: string
}) {
  const r = (tamanho - grossura) / 2
  const volta = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, valor || 0))
  return (
    <div className="anel" style={{ width: tamanho, height: tamanho }} role="img" aria-label={rotulo ?? `${Math.round(v * 100)} %`}>
      <svg width={tamanho} height={tamanho} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} fill="none" stroke="var(--trilho)" strokeWidth={grossura} />
        {v > 0 && <circle cx={tamanho / 2} cy={tamanho / 2} r={r} fill="none" stroke={cor} strokeWidth={grossura}
          strokeLinecap="round" strokeDasharray={volta} strokeDashoffset={volta * (1 - v)} />}
      </svg>
      <div>{children ?? `${Math.round(v * 100)}`}</div>
    </div>
  )
}

export const Barra = ({ valor, cor }: { valor: number; cor?: string }) => (
  <div className="barra-prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.max(0, Math.min(1, valor || 0)) * 100)}>
    <i style={{ transform: `translateX(${Math.max(0, Math.min(1, valor || 0)) * 100 - 100}%)`, background: cor }} />
  </div>
)

export function Visto({ feito, mudar, rotulo }: { feito: boolean; mudar: () => void; rotulo: string }) {
  const [faiscas, setFaiscas] = useState(0)
  return (
    <button type="button" className="visto" data-novo={faiscas > 0 || undefined} role="checkbox" aria-checked={feito} aria-label={rotulo} onClick={() => { if (!feito) setFaiscas(faiscas + 1); mudar() }}><Icone nome="visto" tamanho={16} />
      {feito && faiscas > 0 && <span key={faiscas} className="faiscas" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--a': `${i * 45}deg` } as CSSProperties} />)}</span>}</button>
  )
}

export const Vazio = ({ texto, children }: { texto: string; children?: ReactNode }) => <div className="vazio"><p>{texto}</p>{children}</div>

export function Segmentos({ itens, atual }: { itens: [caminho: string, nome: string][]; atual: string }) {
  const ref = useRef<HTMLElement>(null)
  // No iPhone nem todos cabem: mostra sempre o que está aberto.
  useEffect(() => {
    const a = ref.current!.querySelector<HTMLElement>('[aria-current]')
    if (a) ref.current!.scrollLeft = a.offsetLeft - (ref.current!.clientWidth - a.offsetWidth) / 2
  }, [atual])
  return <nav className="segmentos" ref={ref}>{itens.map(([c, n]) => <a key={c} href={`#/${c}`} aria-current={c === atual ? 'page' : undefined}>{n}</a>)}</nav>
}

export function Folha({ titulo, fechar, larga, children }: { titulo: string; fechar: () => void; larga?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current!.showModal() }, [])
  // O React propaga o `close` de uma folha aberta por cima desta: só conta o desta.
  return (
    <dialog ref={ref} className={`folha ${larga ? 'larga' : ''}`} onClose={(e) => { if (e.target === ref.current) fechar() }}
      onMouseDown={(e) => { if (e.target === ref.current) ref.current!.close() }}>
      <div className="dentro">
        <header><h2>{titulo}</h2><button type="button" className="bt mini icone" aria-label="Fechar" onClick={() => ref.current!.close()}><Icone nome="fechar" /></button></header>
        {children}
      </div>
    </dialog>
  )
}

/* Formulários descritos por campos. */
export interface Campo {
  n: string
  r: string
  t?: 'texto' | 'numero' | 'data' | 'hora' | 'area' | 'escolha' | 'sim'
  op?: readonly (string | readonly [valor: string, nome: string])[]
  /** Sugestões para campos de texto livre. */
  sugestoes?: readonly string[]
  obrig?: boolean
  /** Dois campos seguidos com `meio` ficam lado a lado. */
  meio?: boolean
  dica?: string
}
type Valores = Record<string, unknown>

function Entrada({ c, v }: { c: Campo; v: unknown }) {
  const comum = { name: c.n, required: c.obrig, placeholder: c.dica }
  if (c.t === 'area') return <textarea {...comum} defaultValue={String(v ?? '')} />
  if (c.t === 'sim') return <input type="checkbox" name={c.n} defaultChecked={!!v} />
  if (c.t === 'escolha') {
    return <select name={c.n} defaultValue={String(v ?? '')}>{c.op!.map((o) => {
      const [valor, nome] = typeof o === 'string' ? [o, o] : o
      return <option key={valor} value={valor}>{nome}</option>
    })}</select>
  }
  if (c.t === 'numero') return <input {...comum} inputMode="decimal" autoComplete="off" defaultValue={v === null || v === undefined ? '' : String(v).replace('.', ',')} />
  const tipo = c.t === 'data' ? 'date' : c.t === 'hora' ? 'time' : 'text'
  return (
    <>
      <input {...comum} type={tipo} defaultValue={String(v ?? '')} autoComplete="off" list={c.sugestoes && `s-${c.n}`} />
      {c.sugestoes && <datalist id={`s-${c.n}`}>{c.sugestoes.map((s) => <option key={s} value={s} />)}</datalist>}
    </>
  )
}

export function Formulario({ campos, inicial, gravar, apagar, botao = 'Guardar' }: {
  campos: Campo[]; inicial: Valores; gravar: (v: Valores) => Promise<unknown> | void; apagar?: () => Promise<unknown>; botao?: string
}) {
  const [erro, setErro] = useState('')
  const [confirma, setConfirma] = useState(false)
  async function submeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const dados = new FormData(form)
    const v: Valores = {}
    for (const c of campos) {
      const bruto = String(dados.get(c.n) ?? '').trim()
      if (c.t === 'sim') v[c.n] = dados.has(c.n)
      else if (c.t === 'numero') {
        v[c.n] = lerNumero(bruto)
        if (v[c.n] === null && (bruto || c.obrig)) return setErro(`Escreve um número em "${c.r}".`)
      } else {
        v[c.n] = bruto
        if (c.obrig && !bruto) return setErro(`Falta preencher "${c.r}".`)
      }
    }
    try {
      await gravar(v)
    } catch (erro) {
      return setErro((erro as Error).message)
    }
    form.closest('dialog')?.close()
  }
  const grupos: Campo[][] = []
  for (const c of campos) {
    const ultimo = grupos.at(-1)
    if (c.meio && ultimo?.length === 1 && ultimo[0]!.meio) ultimo.push(c)
    else grupos.push([c])
  }
  return (
    <form className="form" onSubmit={submeter} noValidate>
      {grupos.map((g) => (
        <div key={g[0]!.n} className={g.length > 1 ? 'par' : undefined}>
          {g.map((c) => <label key={c.n} className={`campo ${c.t === 'sim' ? 'sim' : ''}`}><span>{c.r}</span><Entrada c={c} v={inicial[c.n]} /></label>)}
        </div>
      ))}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="linha">
        <button className="bt ouro cresce">{botao}</button>
        {apagar && <button type="button" className="bt perigo" onClick={async (e) => {
          if (!confirma) return setConfirma(true)
          const d = e.currentTarget.closest('dialog')
          await apagar()
          d?.close()
        }}>{confirma ? 'Confirmar' : 'Apagar'}</button>}
      </div>
    </form>
  )
}

/* Mensagem curta no fundo do ecrã. */
let mostrar: (t: string) => void = () => {}
export const avisar = (t: string) => mostrar(t)
export function Toast() {
  const [texto, setTexto] = useState('')
  useEffect(() => { mostrar = setTexto }, [])
  useEffect(() => {
    if (!texto) return
    const t = setTimeout(() => setTexto(''), 2600)
    return () => clearTimeout(t)
  }, [texto])
  return texto ? <div className="toast" role="status">{texto}</div> : null
}

export const corArea = (area: string) => ({ '--cor': `var(--${area})` }) as CSSProperties
