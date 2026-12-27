import { useState } from 'react'
import { guardarDiario } from '../base/db'
import { duracao } from '../base/numeros'
import type { Habito } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Flor } from '../ui/Planta'
import { Anel, Cartao, useAgora, Vazio } from '../ui/ui'
import { definirCronometro, useCronometro } from './cronometro'
import { EditarHabito } from './EditarHabito'
import { ListaHabitos } from './Habitos'
import { chaveDe } from './regrasHabitos'
import type { ItemHabito } from './useHabitos'
import './ladrilhos.css'

function Ladrilho({ x, data, editar }: { x: ItemHabito; data: string; editar: () => void }) {
  const [festa, setFesta] = useState(0)
  const c = useCronometro()
  const aContar = c?.id === x.h.id && c.data === data
  const agora = useAgora(aContar)
  const comTempo = x.h.unidade === 'min' && !x.h.ligacao && !x.feito
  const somar = (n: number) => { if (!x.feito && n >= (x.h.alvo || 1)) setFesta(festa + 1) }
  return (
    <div className="ladrilho" data-cor={x.cor} data-feito={x.feito || undefined} data-zero={x.progresso === 0 || undefined}>
      <i className="onda" style={{ transform: `translateY(${100 - x.progresso * 100}%)` }} />
      <button className="ladrilho-toque" aria-pressed={x.feito} aria-label={`${x.h.nome}: ${x.estado}`} onClick={() => { if (!x.h.ligacao) somar(x.numero + (x.h.passo || x.h.alvo || 1)); x.tocar() }}>
        <Anel valor={x.progresso} tamanho={46} grossura={4} cor="var(--flor)" rotulo={x.estado}><Icone nome={x.feito ? 'visto' : x.icone} tamanho={22} /></Anel>
        <strong>{x.h.nome}</strong>
        <span className="numero">{aContar ? duracao((agora - c.inicio) / 1000) : x.estado}</span>
      </button>
      {x.atual > 0 && <span className="ladrilho-chama" title={`Recorde: ${x.recorde}`}><Icone nome="chama" tamanho={14} />{x.atual}{x.unidade === 'semanas' && ' sem.'}</span>}
      <span className="ladrilho-acoes">
        {comTempo && <button aria-label={aContar ? `Parar o tempo de ${x.h.nome}` : `Contar o tempo de ${x.h.nome}`} onClick={() => {
          if (!aContar) return definirCronometro({ id: x.h.id, data, inicio: Date.now() })
          const n = x.numero + Math.max(1, Math.round((Date.now() - c.inicio) / 60_000))
          definirCronometro(null)
          somar(n)
          guardarDiario(data, chaveDe(x.h), { numero: n })
        }}><Icone nome={aContar ? 'parar' : 'tocar'} tamanho={18} /></button>}
        <button aria-label={`Editar ${x.h.nome}`} onClick={editar}><Icone nome="pontos" tamanho={18} /></button>
      </span>
      {festa > 0 && <span key={festa} className="petalas" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--a': `${i * 36}deg` } as React.CSSProperties} />)}</span>}
    </div>
  )
}

export function Ladrilhos({ itens, data }: { itens: ItemHabito[]; data: string }) {
  const [editar, setEditar] = useState<Partial<Habito> | null>(null)
  const meus = itens.filter((x) => !x.h.evitar)
  const feitos = meus.filter((x) => x.feito)
  return (
    <Cartao titulo="Hábitos" icone="flor" lado={<div className="linha"><strong className="numero">{feitos.length} de {meus.length}</strong><button className="bt mini icone" aria-label="Novo hábito" onClick={() => setEditar({})}><Icone nome="mais" /></button></div>}>
      {feitos.length > 0 && <div className="grinalda" aria-hidden="true">{feitos.map((x) => <Flor key={x.h.id} cor={x.cor} />)}</div>}
      {meus.length ? <div className="ladrilhos">{meus.map((x) => <Ladrilho key={x.h.id} x={x} data={data} editar={() => setEditar(x.h)} />)}</div> : <Vazio texto="Ainda sem hábitos." />}
      {meus.length < itens.length && <div style={{ marginTop: 14 }}><ListaHabitos data={data} soEvitar /></div>}
      {editar && <EditarHabito habito={editar} fechar={() => setEditar(null)} />}
    </Cartao>
  )
}
