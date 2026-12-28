import { useEffect, useState } from 'react'
import type { Diario } from '../base/tipos'
import { useDiario } from '../base/useDiario'
import { Visto } from '../ui/ui'
import { guardarPrioridade, marcarPrioridade } from './repetir'

export const CHAVES = ['prioridade1', 'prioridade2', 'prioridade3'] as const

function Linha({ data, chave, registo, n }: { data: string; chave: string; registo?: Diario; n: number }) {
  const texto = registo?.texto ?? ''
  const feito = registo?.numero === 1
  const [valor, setValor] = useState(texto)
  useEffect(() => setValor(texto), [texto])
  const guardar = () => { if (valor.trim() !== texto) guardarPrioridade(data, chave, valor, feito) }
  return (
    <li className="linha">
      <Visto feito={feito} rotulo={`Prioridade ${n} feita`} mudar={() => { if (registo && texto) marcarPrioridade(registo, !feito) }} />
      <input className={`entrada ${feito ? 'feito' : ''}`} value={valor} placeholder={n === 1 ? 'A que torna o dia um sucesso' : `Prioridade ${n}`} aria-label={`Prioridade ${n}`}
        onChange={(e) => setValor(e.target.value)} onBlur={guardar} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </li>
  )
}

/** As 3 prioridades de um dia. `sugestoes` preenche o primeiro lugar livre. */
export function Prioridades({ data, sugestoes = [] }: { data: string; sugestoes?: string[] }) {
  const diario = useDiario(data)
  const textos = CHAVES.map((c) => diario.get(c)?.texto ?? '')
  const livre = CHAVES.find((_, i) => !textos[i])
  const porUsar = sugestoes.filter((s) => !textos.includes(s))
  return (
    <div className="pilha">
      <ol className="pilha">{CHAVES.map((c, i) => <Linha key={c} data={data} chave={c} n={i + 1} registo={diario.get(c)} />)}</ol>
      {livre && porUsar.length > 0 && (
        <div className="fichas">{porUsar.map((s) => <button key={s} onClick={() => guardarPrioridade(data, livre, s, false)}>{s}</button>)}</div>
      )}
    </div>
  )
}
