import { useEffect, useState } from 'react'
import { guardarDiario } from '../base/db'
import { useDiario } from '../base/useDiario'
import { Visto } from '../ui/ui'

export const CHAVES = ['prioridade1', 'prioridade2', 'prioridade3'] as const

function Linha({ data, chave, texto, feito, n }: { data: string; chave: string; texto: string; feito: boolean; n: number }) {
  const [valor, setValor] = useState(texto)
  useEffect(() => setValor(texto), [texto])
  const guardar = () => { if (valor.trim() !== texto) guardarDiario(data, chave, { texto: valor.trim(), numero: feito && valor.trim() ? 1 : 0 }) }
  return (
    <li className="linha">
      <Visto feito={feito} rotulo={`Prioridade ${n} feita`} mudar={() => texto && guardarDiario(data, chave, { texto, numero: feito ? 0 : 1 })} />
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
      <ol className="pilha">{CHAVES.map((c, i) => <Linha key={c} data={data} chave={c} n={i + 1} texto={textos[i]!} feito={diario.get(c)?.numero === 1} />)}</ol>
      {livre && porUsar.length > 0 && (
        <div className="pilha">
          <p className="nota">Sugestões, por prazo e prioridade:</p>
          <div className="fichas">{porUsar.map((s) => <button key={s} onClick={() => guardarDiario(data, livre, { texto: s })}>{s}</button>)}</div>
        </div>
      )}
    </div>
  )
}
