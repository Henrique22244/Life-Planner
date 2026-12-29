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
import { useFolgas, type ItemHabito } from './useHabitos'
import './ladrilhos.css'

function Ladrilho({ x, i, data, editar }: { x: ItemHabito; i: number; data: string; editar: () => void }) {
  const [festa, setFesta] = useState(0)
  const [toque, setToque] = useState({ n: 0, x: 0, y: 0 })
  const c = useCronometro()
  const aContar = c?.id === x.h.id && c.data === data
  const agora = useAgora(aContar)
  const comTempo = x.h.unidade === 'min' && !x.h.ligacao && !x.feito
  const somar = (n: number) => { if (!x.feito && n >= (x.h.alvo || 1)) setFesta(festa + 1) }
  return (
    <div className="ladrilho" style={{ '--i': Math.min(i, 10) } as React.CSSProperties} data-festa={festa > 0 || undefined} data-cor={x.cor} data-feito={x.feito || undefined} data-zero={x.progresso === 0 || undefined} data-livre={x.livre || undefined}>
      <i className="onda" style={{ transform: `translateY(${100 - x.progresso * 100}%)` }} />
      {toque.n > 0 && <span key={`o${toque.n}`} className="ondulacao" aria-hidden="true" style={{ left: toque.x, top: toque.y }} />}
      <button className="ladrilho-toque" aria-pressed={x.feito} aria-label={`${x.h.nome}: ${x.estado}`} onClick={(e) => {
        const c = e.currentTarget.getBoundingClientRect()
        // Com o teclado não há ponto de toque: parte do anel.
        setToque({ n: toque.n + 1, x: e.detail ? e.clientX - c.left : 35, y: e.detail ? e.clientY - c.top : 35 })
        if (!x.h.ligacao) somar(x.numero + (x.h.passo || x.h.alvo || 1))
        x.tocar()
      }}>
        <Anel valor={x.progresso} tamanho={46} grossura={4} cor="var(--flor)" rotulo={x.estado}><Icone nome={x.feito ? 'visto' : x.icone} tamanho={22} /></Anel>
        <strong>{x.h.nome}</strong>
        <span className="numero">{aContar ? duracao((agora - c.inicio) / 1000) : <span key={x.estado} className={toque.n ? 'sobe' : undefined}>{x.estado}</span>}</span>
        {x.mes.total > 0 && <span className="ladrilho-mes">{x.mes.feitos} de {x.mes.total} dias</span>}
        <span className="ladrilho-forca" role="img" aria-label={`Força: ${Math.round(x.forca * 100)} %`}><span><i style={{ transform: `scaleX(${x.forca})` }} /></span>{Math.round(x.forca * 100)} %</span>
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
  const meus = itens.filter((x) => !x.h.evitar && !x.foraDoDia)
  const contam = meus.filter((x) => !x.livre)
  const feitos = contam.filter((x) => x.feito)
  const folga = useFolgas().has(data)
  return (
    <Cartao titulo="Hábitos" icone="flor" lado={<div className="linha">{contam.length > 0 && <strong className="numero"><span key={feitos.length} className="sobe">{feitos.length}</span> de {contam.length}</strong>}<button className={`bt mini ${folga ? 'ouro' : ''}`} aria-pressed={folga} title="O que não se fizer num dia de folga não parte a sequência nem baixa a força" onClick={() => guardarDiario(data, 'folga', { numero: folga ? 0 : 1 })}>Folga</button><button className="bt mini icone" aria-label="Novo hábito" onClick={() => setEditar({})}><Icone nome="mais" /></button></div>}>
      {feitos.length > 0 && <div className="grinalda" data-completa={feitos.length === contam.length || undefined} aria-hidden="true">{feitos.map((x, i) => <span key={x.h.id} style={{ '--i': i } as React.CSSProperties}><Flor cor={x.cor} /></span>)}</div>}
      {meus.length ? <div className="ladrilhos">{meus.map((x, i) => <Ladrilho key={x.h.id} x={x} i={i} data={data} editar={() => setEditar(x.h)} />)}</div> : <Vazio texto={itens.some((x) => x.foraDoDia) ? 'Neste dia não calha nenhum hábito.' : 'Planta o primeiro hábito. Cada um é uma flor no teu jardim.'} />}
      {itens.some((x) => x.h.evitar) && <div style={{ marginTop: 16 }}><ListaHabitos data={data} soEvitar /></div>}
      {editar && <EditarHabito habito={editar} fechar={() => setEditar(null)} />}
    </Cartao>
  )
}
