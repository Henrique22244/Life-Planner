import { useEffect, useMemo, useRef, useState } from 'react'
import { dataCompleta, deIso, diasDoMes, hoje, mesesDoAno, nomeMes } from '../base/datas'
import { useVivos } from '../ui/ui'
import { dispensado } from './folgas'
import { chaveDe } from './regrasHabitos'
import { useDiasTreino, useMarcas } from './useHabitos'

const PASSO = 14 // largura de uma coluna: quadrado mais intervalo

/** O ano inteiro, um quadrado por dia; quanto mais dourado, mais se cumpriu. */
export function MapaAnual() {
  const atual = Number(hoje().slice(0, 4))
  const [ano, setAno] = useState(atual)
  const [ver, setVer] = useState('tudo')
  const habitos = useVivos('habitos')
  const marcas = useMarcas()
  const conjuntos = useMemo(() => new Map([...marcas].map(([c, d]) => [c, new Set(d)])), [marcas])
  const treinos = useDiasTreino()
  const dias = mesesDoAno(ano).flatMap(diasDoMes)
  const antes = (deIso(dias[0]!).getDay() + 6) % 7
  const rotina = habitos.filter((h) => !h.evitar)
  const feito = (id: string, d: string) => {
    const h = habitos.find((x) => x.id === id)!
    const marcado = conjuntos.get(chaveDe(h))?.has(d) ?? false
    return h.evitar ? d >= (h.desde ?? d) && !marcado : marcado
  }
  const valor = (d: string) => {
    if (d > hoje()) return 0
    if (ver === 'treino') return treinos.has(d) ? 1 : 0
    if (ver !== 'tudo') return feito(ver, d) ? 1 : 0
    const conta = rotina.filter((h) => feito(h.id, d) || !dispensado(h, d))
    return (Number(treinos.has(d)) + conta.filter((h) => feito(h.id, d)).length) / (conta.length + 1)
  }
  const valores = dias.map(valor)
  const n = valores.filter((v) => v > 0).length
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const i = dias.indexOf(hoje())
    if (i >= 0) caixa.current!.scrollLeft = Math.floor((i + antes) / 7) * PASSO - caixa.current!.clientWidth * 0.8
  }, [ano])
  return (
    <>
      <div className="acoes" style={{ marginBottom: 12 }}>
        <select className="simples" aria-label="O que mostrar no mapa" value={ver} onChange={(e) => setVer(e.target.value)}>
          <option value="tudo">Tudo</option><option value="treino">Treino</option>{habitos.map((h) => <option key={h.id} value={h.id}>{h.nome}</option>)}
        </select>
        <div className="fichas">{[atual - 1, atual].map((a) => <button key={a} aria-pressed={a === ano} onClick={() => setAno(a)}>{a}</button>)}</div>
        <span className="nota">{n} {n === 1 ? 'dia' : 'dias'}</span>
      </div>
      <div className="ano-mapa" ref={caixa}>
        <div className="meses" aria-hidden="true">{mesesDoAno(ano).map((m) => <span key={m} style={{ gridColumn: Math.floor((dias.indexOf(`${m}-01`) + antes) / 7) + 1 }}>{nomeMes(m).slice(0, 3)}</span>)}</div>
        <div className="dias" role="img" aria-label={`Mapa de ${ano}: ${n} dias com alguma coisa cumprida`}>
        {Array.from({ length: antes }, (_, i) => <span key={i} />)}
        {dias.map((d, i) => <i key={d} title={`${dataCompleta(d)}: ${Math.round(valores[i]! * 100)} %`} className={d === hoje() ? 'hoje' : ''}
          style={valores[i] ? { background: `color-mix(in oklab, var(--ouro) ${Math.round(35 + valores[i]! * 65)}%, var(--trilho))` } : undefined} />)}
        </div>
      </div>
    </>
  )
}
