import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { vivos, type NomeTabela, type Tabelas } from '../base/db'
import { lerNumero } from '../base/numeros'
import { CampoTempo, ComSugestoes, Escolha, type Opcao } from './Escolha'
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

const Chao = () => <ellipse className="chao" cx="42" cy="54" rx="40" ry="9" />
const DESENHOS_VAZIO = {
  rebento: <><path className="traco" d="M42 53V30" /><path className="forte" d="M42 40c-6-11-16-11-20-8 3 9 12 13 20 8zM42 33c5-12 15-13 20-10-2 10-11 15-20 10z" /></>,
  barco: <><path className="forte" d="M18 40h48L55 53H29z" /><path className="tom" d="M42 12l17 25H25z" /></>,
  moedas: <><path className="tom" d="M20 44h26v10H20zM24 33h26v10H24z" /><circle className="luz" cx="58" cy="41" r="13" /><path className="traco" d="M58 34v14" /></>,
  montanha: <><path className="tom" d="M8 54l22-32 12 16 9-11 24 27z" /><path className="traco" d="M30 22V8" /><path className="luz" d="M30 8l13 5-13 5z" /></>,
  mala: <><path className="traco" d="M34 24v-9h16v9" /><rect className="forte" x="18" y="24" width="48" height="30" rx="5" /><path className="tom" d="M28 24h5v30h-5zM51 24h5v30h-5z" /></>,
  livros: <><path className="tom" d="M20 18h11v36H20z" /><path className="forte" d="M32 12h13v42H32z" /><path className="luz" d="M48 21l10-4 13 34-10 4z" /></>,
  moldura: <><rect className="tom" x="14" y="10" width="56" height="42" rx="4" /><circle className="luz" cx="54" cy="23" r="5" /><path className="forte" d="M19 47l15-19 10 12 7-7 14 14z" /></>,
}
/** Ecrã sem nada: um desenho e o próximo passo. */
export const Vazio = ({ texto, desenho = 'rebento', children }: { texto: string; desenho?: keyof typeof DESENHOS_VAZIO; children?: ReactNode }) => (
  <div className="vazio"><svg viewBox="0 0 84 64" aria-hidden="true"><Chao />{DESENHOS_VAZIO[desenho]}</svg><div><p>{texto}</p>{children}</div></div>
)

export function Segmentos({ itens, atual }: { itens: [caminho: string, nome: string][]; atual: string }) {
  const ref = useRef<HTMLElement>(null)
  // No iPhone nem todos cabem: mostra sempre o que está aberto.
  useEffect(() => {
    const a = ref.current!.querySelector<HTMLElement>('[aria-current]')
    if (a) ref.current!.scrollLeft = a.offsetLeft - (ref.current!.clientWidth - a.offsetWidth) / 2
  }, [atual])
  return <nav className="segmentos" ref={ref}>{itens.map(([c, n]) => <a key={c} href={`#/${c}`} aria-current={c === atual ? 'page' : undefined}>{n}</a>)}</nav>
}

/* Onde se tocou por último: é dali que a folha cresce. Com o teclado não há toque, e a folha entra de baixo. */
let toque: { caixa: DOMRect; quando: number } | null = null
if (typeof window !== 'undefined') window.addEventListener('click', (e) => {
  const alvo = e.detail > 0 && (e.target as Element).closest?.('button, a, label')
  toque = alvo ? { caixa: alvo.getBoundingClientRect(), quando: e.timeStamp } : null
}, true)

export function Folha({ titulo, fechar, larga, children }: { titulo: string; fechar: () => void; larga?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    if (!toque || performance.now() - toque.quando > 600) return
    const [a, b] = [toque.caixa, { x: d.offsetLeft, y: d.offsetTop, width: d.offsetWidth, height: d.offsetHeight }]
    d.style.setProperty('--dx', `${a.x + a.width / 2 - b.x - b.width / 2}px`)
    d.style.setProperty('--dy', `${a.y + a.height / 2 - b.y - b.height / 2}px`)
    d.style.setProperty('--ex', String(Math.max(0.1, Math.min(1, a.width / b.width))))
    d.style.setProperty('--ey', String(Math.max(0.1, Math.min(1, a.height / b.height))))
    d.dataset.de = ''
  }, [])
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
  t?: 'texto' | 'numero' | 'data' | 'hora' | 'area' | 'escolha' | 'sim' | 'email' | 'palavra' | 'palavra-nova'
  op?: readonly Opcao[]
  /** Desenho de cada opção de uma escolha. */
  desenho?: (valor: string) => ReactNode
  /** Sugestões para campos de texto livre. */
  sugestoes?: readonly string[]
  obrig?: boolean
  /** Dois campos seguidos com `meio` ficam lado a lado. */
  meio?: boolean
  dica?: string
}
type Valores = Record<string, unknown>

function EntradaEscolha({ c, v }: { c: Campo; v: string }) {
  const [valor, setValor] = useState(v)
  return <Escolha className="campo-escolha" nome={c.n} rotulo={c.r} opcoes={c.op!} valor={valor} mudar={setValor} desenho={c.desenho} />
}

function Entrada({ c, v }: { c: Campo; v: unknown }) {
  const comum = { name: c.n, required: c.obrig, placeholder: c.dica }
  if (c.t === 'area') return <textarea {...comum} defaultValue={String(v ?? '')} />
  if (c.t === 'sim') return <input type="checkbox" name={c.n} defaultChecked={!!v} />
  if (c.t === 'escolha') return <EntradaEscolha c={c} v={String(v ?? '')} />
  if (c.t === 'numero') return <input {...comum} inputMode="decimal" autoComplete="off" defaultValue={v === null || v === undefined ? '' : String(v).replace('.', ',')} />
  if (c.t === 'email') return <input {...comum} type="email" autoComplete="username" autoCapitalize="none" defaultValue={String(v ?? '')} />
  if (c.t === 'palavra' || c.t === 'palavra-nova') return <input {...comum} type="password" autoComplete={c.t === 'palavra' ? 'current-password' : 'new-password'} />
  if (c.t === 'data' || c.t === 'hora') return <CampoTempo name={c.n} required={c.obrig} tipo={c.t === 'data' ? 'date' : 'time'} inicial={String(v ?? '')} rotulo={c.r} />
  if (c.sugestoes) return <ComSugestoes {...comum} sugestoes={c.sugestoes} inicial={String(v ?? '')} rotulo={c.r} />
  return <input {...comum} type="text" defaultValue={String(v ?? '')} autoComplete="off" />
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
