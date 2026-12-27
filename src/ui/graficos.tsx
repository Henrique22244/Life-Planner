import { useEffect, useState, type PointerEvent } from 'react'
import { pct } from '../base/numeros'

type Formato = (v: number) => string
export interface SerieGrafico { nome: string; cor: string; valores: (number | null)[] }

function useLargura() {
  // O elemento só existe quando há dados: por isso é estado e não uma ref.
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!el) return
    const o = new ResizeObserver(([e]) => setW(Math.floor(e!.contentRect.width)))
    o.observe(el)
    return () => o.disconnect()
  }, [el])
  return [setEl, w] as const
}

/** Marcas redondas do eixo, entre o mínimo e o máximo. */
export function marcas(min: number, max: number, n = 3): number[] {
  if (min === max) { min -= 1; max += 1 }
  const bruto = (max - min) / n
  const p = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= bruto)!
  const de = Math.floor(min / passo)
  const ate = Math.ceil(max / passo)
  return Array.from({ length: ate - de + 1 }, (_, i) => (de + i) * passo)
}
const curto = (v: number) => (Math.abs(v) >= 10_000 ? `${(v / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} mil` : v.toLocaleString('pt-PT', { maximumFractionDigits: 2 }))

const Tabela = ({ series, rotulos, formato }: { series: SerieGrafico[]; rotulos: string[]; formato: Formato }) => (
  <details className="dados"><summary>Ver em tabela</summary><div className="rolar"><table className="tabela">
    <thead><tr><th />{series.map((s) => <th key={s.nome} className="d">{s.nome}</th>)}</tr></thead>
    <tbody>{rotulos.map((r, i) => series.some((s) => s.valores[i] !== null) && <tr key={r}><td>{r}</td>{series.map((s) => <td key={s.nome} className="d">{s.valores[i] === null ? '—' : formato(s.valores[i]!)}</td>)}</tr>)}</tbody>
  </table></div></details>
)

export function Grafico({ tipo, series, rotulos, formato, alvo, altura = 200, deZero }: {
  tipo: 'linha' | 'colunas'; series: SerieGrafico[]; rotulos: string[]; formato: Formato
  alvo?: { nome: string; valor: number }; altura?: number; deZero?: boolean
}) {
  const [ref, w] = useLargura()
  const [i, setI] = useState<number | null>(null)
  const todos = series.flatMap((s) => s.valores).filter((v): v is number => v !== null)
  if (!todos.length) return <p className="nota">Sem dados.</p>
  if (alvo) todos.push(alvo.valor)
  if (deZero || tipo === 'colunas') todos.push(0)
  const eixo = marcas(Math.min(...todos), Math.max(...todos))
  const [min, max] = [eixo[0]!, eixo.at(-1)!]
  const esq = 10 + Math.max(...eixo.map((v) => curto(v).length)) * 6.5
  const [topo, baixo, dir] = [18, 24, 12]
  const y = (v: number) => topo + (altura - topo - baixo) * (1 - (v - min) / (max - min))
  const banda = (w - esq - dir) / rotulos.length
  const x = (k: number) => esq + banda * (k + 0.5)
  const saltar = Math.ceil(rotulos.length / Math.max(1, Math.floor((w - esq) / 44)))
  const apontar = (e: PointerEvent<SVGSVGElement>) => {
    const k = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - esq) / banda)
    setI(k >= 0 && k < rotulos.length ? k : null)
  }
  // Sem apontar, o destaque é da coluna mais recente.
  const ultima = rotulos.findLastIndex((_, k) => series.some((s) => s.valores[k]))
  const largura = Math.min(24, (banda * 0.7) / series.length - 2)
  return (
    <figure>
      <div className="grafico" ref={ref} style={{ minHeight: altura }}>
        {w > 0 && <svg width={w} height={altura} onPointerMove={apontar} onPointerDown={apontar} onPointerLeave={() => setI(null)}
          role="img" aria-label={`Gráfico de ${series.map((s) => s.nome).join(', ')}. Os valores estão na tabela abaixo.`}>
          {eixo.map((v) => <g key={v}><line className={v === (min < 0 && max >= 0 ? 0 : min) ? 'base' : 'guia'} x1={esq} x2={w - dir} y1={y(v)} y2={y(v)} /><text x={esq - 7} y={y(v) + 4} textAnchor="end">{curto(v)}</text></g>)}
          {rotulos.map((r, k) => k % saltar === 0 && <text key={r} x={x(k)} y={altura - 6} textAnchor="middle">{r}</text>)}
          {i !== null && <line x1={x(i)} x2={x(i)} y1={topo} y2={altura - baixo} stroke="var(--texto3)" />}
          {tipo === 'colunas' && series.map((s, si) => s.valores.map((v, k) => {
            if (!v) return null
            const x0 = x(k) - (series.length * (largura + 2) - 2) / 2 + si * (largura + 2)
            const [cima, h] = [Math.min(y(v), y(0)), Math.abs(y(v) - y(0))]
            const r = Math.min(4, h, largura / 2)
            const d = v > 0
              ? `M${x0},${cima + h}V${cima + r}Q${x0},${cima} ${x0 + r},${cima}H${x0 + largura - r}Q${x0 + largura},${cima} ${x0 + largura},${cima + r}V${cima + h}Z`
              : `M${x0},${cima}V${cima + h - r}Q${x0},${cima + h} ${x0 + r},${cima + h}H${x0 + largura - r}Q${x0 + largura},${cima + h} ${x0 + largura},${cima + h - r}V${cima}Z`
            return <path key={`${s.nome}${k}`} d={d} fill={s.cor} opacity={k === (i ?? ultima) ? 1 : 0.5} />
          }))}
          {alvo && <g><line x1={esq} x2={w - dir} y1={y(alvo.valor)} y2={y(alvo.valor)} stroke="var(--texto2)" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={esq + 4} y={y(alvo.valor) - 5} style={{ fill: 'var(--texto2)' }}>{alvo.nome} {formato(alvo.valor)}</text></g>}
          {tipo === 'linha' && series.map((s) => {
            const pts = s.valores.flatMap((v, k) => (v === null ? [] : [[x(k), y(v), v] as const]))
            const fim = pts.at(-1)
            if (!fim) return null
            const d = pts.map(([a, b], k) => `${k ? 'L' : 'M'}${a},${b}`).join('')
            return (
              <g key={s.nome}>
                {series.length === 1 && <path d={`${d}L${fim[0]},${y(min)}L${pts[0]![0]},${y(min)}Z`} fill={s.cor} opacity="0.14" />}
                <path d={d} fill="none" stroke={s.cor} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={fim[0]} cy={fim[1]} r="5.5" fill={s.cor} stroke="var(--sup)" strokeWidth="2" />
                {series.length === 1 && i === null && <text className="fim" x={Math.min(fim[0], w - dir)} y={fim[1] - 10} textAnchor="end">{formato(fim[2])}</text>}
                {i !== null && s.valores[i] !== null && <circle cx={x(i)} cy={y(s.valores[i]!)} r="4.5" fill={s.cor} stroke="var(--sup)" strokeWidth="2" />}
              </g>
            )
          })}
        </svg>}
        {i !== null && series.some((s) => s.valores[i] !== null) && (
          <div className="dica" style={{ top: 0, ...(x(i) > w / 2 ? { right: w - x(i) + 10 } : { left: x(i) + 10 }) }}>
            <b>{rotulos[i]}</b>
            {series.map((s) => <div key={s.nome}>{series.length > 1 && `${s.nome}: `}{s.valores[i] === null ? '—' : formato(s.valores[i]!)}</div>)}
          </div>
        )}
      </div>
      {series.length > 1 && <div className="legenda">{series.map((s) => <span key={s.nome}><i style={{ background: s.cor }} />{s.nome}</span>)}</div>}
      <Tabela series={series} rotulos={rotulos} formato={formato} />
    </figure>
  )
}

/** Cores das fatias, por ordem; validadas para o fundo escuro. Da nona em diante ficam neutras. */
const FATIAS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `var(--f${n})`)

/** Distribuição em anel: apontar (ou tocar) numa fatia ou na legenda mostra o valor. */
export function GraficoCircular({ itens, formato }: { itens: { nome: string; valor: number }[]; formato: Formato }) {
  const [dica, setDica] = useState<{ k: number; top: number; left?: number; right?: number } | null>(null)
  const total = itens.reduce((s, x) => s + x.valor, 0)
  if (total <= 0) return <p className="nota">Sem dados.</p>
  const raio = 70
  const volta = 2 * Math.PI * raio
  const cor = (k: number) => FATIAS[k] ?? 'var(--texto3)'
  const parte = (v: number) => pct((v / total) * 100, 1)
  const apontar = (k: number) => (e: PointerEvent) => {
    const c = e.currentTarget.closest('.circular')!.getBoundingClientRect()
    const [x, top] = [e.clientX - c.left, e.clientY - c.top + 12]
    setDica(x > c.width / 2 ? { k, top, right: c.width - x + 8 } : { k, top, left: x + 8 })
  }
  const eventos = (k: number) => ({ onPointerMove: apontar(k), onPointerDown: apontar(k), onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') setDica(null) } })
  let antes = 0
  const sobre = dica && itens[dica.k]
  return (
    <figure>
      <div className="circular">
        <svg width="176" height="176" viewBox="0 0 176 176" role="img" aria-label="Gráfico circular. Os valores estão na tabela abaixo.">
          {itens.map((x, k) => {
            const arco = (x.valor / total) * volta
            const inicio = antes
            antes += arco
            return <circle key={x.nome} cx="88" cy="88" r={raio} fill="none" stroke={cor(k)} strokeWidth="18" transform="rotate(-90 88 88)"
              strokeDasharray={`${itens.length > 1 ? Math.max(1.5, arco - 2) : arco} ${volta}`} strokeDashoffset={-inicio} opacity={sobre && dica.k !== k ? 0.4 : 1} {...eventos(k)} />
          })}
          <text x="88" y="82" textAnchor="middle" className="rotulo">Total</text>
          <text x="88" y="102" textAnchor="middle" className="total">{formato(total)}</text>
        </svg>
        <ul>{itens.map((x, k) => (
          <li key={x.nome} className={dica?.k === k ? 'ativo' : ''} {...eventos(k)}><i style={{ background: cor(k) }} /><span className="corta">{x.nome}</span><span className="numero">{parte(x.valor)}</span></li>
        ))}</ul>
        {sobre && <div className="dica" style={{ top: dica.top, left: dica.left, right: dica.right }}><b>{sobre.nome}</b><div>{formato(sobre.valor)}</div><div>{parte(sobre.valor)} do total</div></div>}
      </div>
      <Tabela series={[{ nome: 'Valor', cor: '', valores: itens.map((x) => x.valor) }]} rotulos={itens.map((x) => x.nome)} formato={formato} />
    </figure>
  )
}

export function BarrasH({ itens, formato, cor = 'var(--cor)' }: { itens: { nome: string; valor: number }[]; formato: Formato; cor?: string }) {
  const max = Math.max(...itens.map((x) => x.valor), 0) || 1
  return (
    <div className="barrash">{itens.map((x) => (
      <div key={x.nome}>
        <div className="topo"><span className="corta">{x.nome}</span><span className="numero">{formato(x.valor)}</span></div>
        <div className="barra-prog" style={{ background: 'transparent' }}><i style={{ width: `${(x.valor / max) * 100}%`, background: cor, borderRadius: '0 4px 4px 0' }} /></div>
      </div>
    ))}</div>
  )
}
