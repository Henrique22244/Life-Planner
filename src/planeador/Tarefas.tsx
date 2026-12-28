import { useState } from 'react'
import { hoje, dataCurta, faltam, somarDias } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import type { Repete, Tarefa } from '../base/tipos'
import { Faixa } from '../ui/Faixa'
import { Icone } from '../ui/icones'
import { avisar, Cartao, Folha, Formulario, useVivos, Vazio, Visto } from '../ui/ui'
import { abertas, dentroDoPrazo, porPrazo, PRAZOS, PRIORIDADES } from './regras'
import { alterarTarefa, concluidaEm, lerPassos, REPETICOES } from './repetir'

const NOVA: Partial<Tarefa> = { titulo: '', prazo: '', prioridade: 'Média', categoria: '', estado: 'Por fazer', notas: '', repete: '' }
const VAZIOS: Record<string, string> = { Atrasadas: 'Nada atrasado.', 'Com prazo': 'Nenhum prazo por agora.', 'Sem prazo': 'Aqui ficam as ideias ainda sem data.', Feitas: 'As tarefas concluídas aparecem aqui.' }
const NOME_REPETE = new Map(REPETICOES)

async function mudarTarefa(id: string, mudancas: Partial<Tarefa>) {
  const seguinte = await alterarTarefa(id, mudancas)
  if (seguinte) avisar(`Feita. A próxima é a ${dataCurta(seguinte)}`)
}

export function EditarTarefa({ tarefa, fechar }: { tarefa: Partial<Tarefa>; fechar: () => void }) {
  const categorias = [...new Set(useVivos('tarefas').map((t) => t.categoria).filter(Boolean))].sort()
  const id = tarefa.id
  return (
    <Folha titulo={id ? 'Editar tarefa' : 'Nova tarefa'} fechar={fechar}>
      <Formulario inicial={{ ...NOVA, ...tarefa, passos: (tarefa.passos ?? []).map((p) => p.texto).join('\n') }} campos={[
        { n: 'titulo', r: 'Tarefa', obrig: true },
        { n: 'prazo', r: 'Prazo', t: 'data', meio: true },
        { n: 'prioridade', r: 'Prioridade', t: 'escolha', op: PRIORIDADES, meio: true },
        { n: 'categoria', r: 'Categoria', sugestoes: categorias, meio: true },
        { n: 'estado', r: 'Estado', t: 'escolha', op: ['Por fazer', 'Em curso', 'Feita'], meio: true },
        { n: 'repete', r: 'Repetir', t: 'escolha', op: REPETICOES },
        { n: 'passos', r: 'Subtarefas, uma por linha', t: 'area' },
        { n: 'notas', r: 'Notas', t: 'area' },
      ]} gravar={(v) => {
        if (v.repete && !v.prazo) throw new Error('Para se repetir, a tarefa precisa de um prazo.')
        const dados = { ...v, repete: v.repete as Repete, passos: lerPassos(v.passos as string, tarefa.passos), diaMes: v.prazo === tarefa.prazo ? tarefa.diaMes : undefined } as unknown as Tarefa
        return id ? mudarTarefa(id, dados) : criar('tarefas', { ...dados, feitaEm: dados.estado === 'Feita' ? hoje() : '' })
      }}
        apagar={id ? () => apagar('tarefas', id) : undefined} />
    </Folha>
  )
}

export function ListaTarefas({ tarefas, vazio }: { tarefas: Tarefa[]; vazio: string }) {
  const [editar, setEditar] = useState<Tarefa | null>(null)
  const [aberta, setAberta] = useState('')
  if (!tarefas.length) return <Vazio desenho="barco" texto={vazio} />
  return (
    <>
      <ul className="lista">{tarefas.map((t) => (
        <li key={t.id} className={t.passos?.length ? 'com-passos' : undefined}>
          <Visto feito={t.estado === 'Feita'} rotulo={`${t.titulo} feita`} mudar={() => mudarTarefa(t.id, { estado: t.estado === 'Feita' ? 'Por fazer' : 'Feita' })} />
          <button className="toque" onClick={() => setEditar(t)}>
            <strong className={t.estado === 'Feita' ? 'feito' : ''}>{t.titulo}</strong>
            <span>{[t.categoria, t.estado === 'Em curso' && 'em curso', t.estado === 'Feita' ? `feita a ${dataCurta(concluidaEm(t))}` : t.prazo && `${dataCurta(t.prazo)}, ${faltam(t.prazo)}`, t.repete && NOME_REPETE.get(t.repete)!.toLowerCase()].filter(Boolean).join(' · ') || 'sem prazo'}</span>
          </button>
          {t.estado !== 'Feita' && (t.prioridade === 'Extrema' || t.prioridade === 'Alta') && <span className={`etiqueta ${t.prioridade === 'Extrema' ? 'alerta' : 'ouro'}`}>{t.prioridade}</span>}
          {!!t.passos?.length && <button className="bt mini passos-botao" aria-expanded={aberta === t.id} aria-label={`Subtarefas de ${t.titulo}: ${t.passos.filter((p) => p.feito).length} de ${t.passos.length} feitas`} onClick={() => setAberta(aberta === t.id ? '' : t.id)}>{t.passos.filter((p) => p.feito).length}/{t.passos.length}<Icone nome="direita" tamanho={14} /></button>}
          {aberta === t.id && <ul className="passos">{t.passos?.map((p, i) => (
            <li key={i}><Visto feito={p.feito} rotulo={p.texto} mudar={() => alterar('tarefas', t.id, (atual) => ({ passos: atual.passos?.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)) }))} /><span className={p.feito ? 'feito' : ''}>{p.texto}</span></li>
          ))}</ul>}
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
  const concluidas = todas.filter((t) => t.estado === 'Feita' && concluidaEm(t) > somarDias(d, -7)).length
  const vistas = (feitas ? todas.filter((t) => t.estado === 'Feita') : abertas(todas).filter((t) => !prazo || dentroDoPrazo(t, d, prazo)))
    .filter((t) => !categoria || t.categoria === categoria).sort(porPrazo)
  const grupos: [string, Tarefa[]][] = feitas ? [['Feitas', [...vistas].sort((a, b) => concluidaEm(b).localeCompare(concluidaEm(a)))]] : [
    ['Atrasadas', vistas.filter((t) => t.prazo && t.prazo < d)],
    ['Com prazo', vistas.filter((t) => t.prazo >= d)],
    ...(prazo ? [] : [['Sem prazo', vistas.filter((t) => !t.prazo)] as [string, Tarefa[]]]),
  ]
  return (
    <>
      <Faixa cena="barcos" n={concluidas} titulo="Tarefas" sub={`${abertas(todas).length} por fazer, ${concluidas} ${concluidas === 1 ? 'concluída' : 'concluídas'} em 7 dias`}><button className="bt ouro" onClick={() => setNova(true)}><Icone nome="mais" />Nova tarefa</button></Faixa>
      <div className="fichas" style={{ marginBottom: 16 }}>
        <button aria-pressed={!categoria} onClick={() => setCategoria('')}>Todas</button>
        {categorias.map((c) => <button key={c} aria-pressed={categoria === c} onClick={() => setCategoria(c)}>{c}</button>)}
        <button aria-pressed={feitas} onClick={() => setFeitas(!feitas)}>Ver feitas</button>
      </div>
      {!feitas && <div className="fichas" role="group" aria-label="Data limite" style={{ marginBottom: 16 }}>
        <button aria-pressed={!prazo} onClick={() => setPrazo(0)}>Qualquer prazo</button>
        {PRAZOS.map(([dias, nome]) => <button key={dias} aria-pressed={prazo === dias} onClick={() => setPrazo(dias)}>{nome}</button>)}
      </div>}
      <div className="grelha g3">{grupos.map(([nome, ts]) => (
        <Cartao key={nome} titulo={nome} lado={<span className="nota">{ts.length}</span>}><ListaTarefas tarefas={ts} vazio={VAZIOS[nome]!} /></Cartao>
      ))}</div>
      {nova && <EditarTarefa tarefa={{ categoria }} fechar={() => setNova(false)} />}
    </>
  )
}
