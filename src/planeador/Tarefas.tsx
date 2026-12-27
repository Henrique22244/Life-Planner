import { useState } from 'react'
import { hoje, dataCurta, faltam } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import type { Tarefa } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio, Visto } from '../ui/ui'
import { abertas, dentroDoPrazo, porPrazo, PRAZOS, PRIORIDADES } from './regras'

const NOVA: Partial<Tarefa> = { titulo: '', prazo: '', prioridade: 'Média', categoria: '', estado: 'Por fazer', notas: '' }

export function EditarTarefa({ tarefa, fechar }: { tarefa: Partial<Tarefa>; fechar: () => void }) {
  const categorias = [...new Set(useVivos('tarefas').map((t) => t.categoria).filter(Boolean))].sort()
  const id = tarefa.id
  return (
    <Folha titulo={id ? 'Editar tarefa' : 'Nova tarefa'} fechar={fechar}>
      <Formulario inicial={{ ...NOVA, ...tarefa }} campos={[
        { n: 'titulo', r: 'Tarefa', obrig: true },
        { n: 'prazo', r: 'Prazo', t: 'data', meio: true },
        { n: 'prioridade', r: 'Prioridade', t: 'escolha', op: PRIORIDADES, meio: true },
        { n: 'categoria', r: 'Categoria', sugestoes: categorias, meio: true },
        { n: 'estado', r: 'Estado', t: 'escolha', op: ['Por fazer', 'Em curso', 'Feita'], meio: true },
        { n: 'notas', r: 'Notas', t: 'area' },
      ]} gravar={(v) => (id ? alterar('tarefas', id, v as Partial<Tarefa>) : criar('tarefas', v as unknown as Tarefa))}
        apagar={id ? () => apagar('tarefas', id) : undefined} />
    </Folha>
  )
}

export function ListaTarefas({ tarefas, vazio }: { tarefas: Tarefa[]; vazio: string }) {
  const [editar, setEditar] = useState<Tarefa | null>(null)
  if (!tarefas.length) return <Vazio texto={vazio} />
  return (
    <>
      <ul className="lista">{tarefas.map((t) => (
        <li key={t.id}>
          <Visto feito={t.estado === 'Feita'} rotulo={`${t.titulo} feita`} mudar={() => alterar('tarefas', t.id, { estado: t.estado === 'Feita' ? 'Por fazer' : 'Feita' })} />
          <button className="toque" onClick={() => setEditar(t)}>
            <strong className={t.estado === 'Feita' ? 'feito' : ''}>{t.titulo}</strong>
            <span>{[t.categoria, t.estado === 'Em curso' && 'em curso', t.prazo && `${dataCurta(t.prazo)}, ${faltam(t.prazo)}`].filter(Boolean).join(' · ') || 'sem prazo'}</span>
          </button>
          {t.estado !== 'Feita' && (t.prioridade === 'Extrema' || t.prioridade === 'Alta') && <span className={`etiqueta ${t.prioridade === 'Extrema' ? 'alerta' : 'ouro'}`}>{t.prioridade}</span>}
        </li>
      ))}</ul>
      {editar && <EditarTarefa tarefa={editar} fechar={() => setEditar(null)} />}
    </>
  )
}

export function Tarefas() {
  const todas = useVivos('tarefas')
  const [nova, setNova] = useState(false)
  const [categoria, setCategoria] = useState('')
  const [feitas, setFeitas] = useState(false)
  const [prazo, setPrazo] = useState(0)
  const categorias = [...new Set(todas.map((t) => t.categoria).filter(Boolean))].sort()
  const d = hoje()
  const vistas = (feitas ? todas.filter((t) => t.estado === 'Feita') : abertas(todas).filter((t) => !prazo || dentroDoPrazo(t, d, prazo)))
    .filter((t) => !categoria || t.categoria === categoria).sort(porPrazo)
  const grupos: [string, Tarefa[]][] = feitas ? [['Feitas', [...vistas].reverse()]] : [
    ['Atrasadas', vistas.filter((t) => t.prazo && t.prazo < d)],
    ['Com prazo', vistas.filter((t) => t.prazo >= d)],
    ...(prazo ? [] : [['Sem prazo', vistas.filter((t) => !t.prazo)] as [string, Tarefa[]]]),
  ]
  return (
    <>
      <Cabeca titulo="Tarefas" sub={`${abertas(todas).length} por fazer`}><button className="bt ouro" onClick={() => setNova(true)}><Icone nome="mais" />Nova tarefa</button></Cabeca>
      <div className="fichas" style={{ marginBottom: 14 }}>
        <button aria-pressed={!categoria} onClick={() => setCategoria('')}>Todas</button>
        {categorias.map((c) => <button key={c} aria-pressed={categoria === c} onClick={() => setCategoria(c)}>{c}</button>)}
        <button aria-pressed={feitas} onClick={() => setFeitas(!feitas)}>Ver feitas</button>
      </div>
      {!feitas && <div className="fichas" role="group" aria-label="Data limite" style={{ marginBottom: 14 }}>
        <button aria-pressed={!prazo} onClick={() => setPrazo(0)}>Qualquer prazo</button>
        {PRAZOS.map(([dias, nome]) => <button key={dias} aria-pressed={prazo === dias} onClick={() => setPrazo(dias)}>{nome}</button>)}
      </div>}
      <div className="grelha g3">{grupos.map(([nome, ts]) => (
        <Cartao key={nome} titulo={nome} lado={<span className="nota">{ts.length}</span>}><ListaTarefas tarefas={ts} vazio="Nada aqui." /></Cartao>
      ))}</div>
      {nova && <EditarTarefa tarefa={{ categoria }} fechar={() => setNova(false)} />}
    </>
  )
}
