import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { dataLonga, hoje, somarDias } from '../base/datas'
import { alterar, apagar, db, guardarDiario } from '../base/db'
import { useDefinicao } from '../base/metas'
import type { Bloco } from '../base/tipos'
import { useDiario } from '../base/useDiario'
import { ListaHabitos } from '../saude/Habitos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio, Visto } from '../ui/ui'
import { alterarSeguintes, apagarSeguintes, gravarBloco, REPETICOES_BLOCO, type RepeteBloco } from './blocos'
import { Foco } from './Foco'
import { Prioridades } from './Prioridades'
import { abertas, porPrazo, resumoDoDia } from './regras'
import { concluidaEm } from './repetir'
import { EditarTarefa, ListaTarefas } from './Tarefas'

export interface Rotina { manha: string[]; fecho: string[] }
export const ROTINA_BASE: Rotina = {
  manha: ['Ver o dia e as prioridades', 'Registar o sono', 'Começar pela tarefa mais difícil'],
  fecho: ['Marcar o que ficou feito', 'Escrever o que ficou pendente', 'Escolher as 3 prioridades de amanhã'],
}

export function EditarBloco({ bloco, fechar }: { bloco: Partial<Bloco> & { data: string }; fechar: () => void }) {
  const id = bloco.id
  const [todos, setTodos] = useState(false)
  return (
    <Folha titulo={id ? 'Editar bloco' : 'Novo bloco'} fechar={fechar}>
      {bloco.serie && <label className="campo sim" style={{ marginBottom: 16 }}><span>Mudar ou apagar também os seguintes</span><input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} /></label>}
      <Formulario inicial={{ tipo: 'Foco', inicio: '08:00', fim: '09:30', repete: '', ate: somarDias(bloco.data, 84), ...bloco }} campos={[
        { n: 'titulo', r: 'O que vais fazer', obrig: true },
        { n: 'data', r: 'Dia', t: 'data', obrig: true, meio: true },
        { n: 'tipo', r: 'Tipo', t: 'escolha', op: ['Foco', 'Compromisso', 'Treino', 'Pessoal'], meio: true },
        { n: 'inicio', r: 'Começa', t: 'hora', obrig: true, meio: true },
        { n: 'fim', r: 'Acaba', t: 'hora', obrig: true, meio: true },
        ...(bloco.serie ? [] : [{ n: 'repete', r: 'Repetir', t: 'escolha' as const, op: REPETICOES_BLOCO, meio: true }, { n: 'ate', r: 'Repetir até', t: 'data' as const, meio: true }]),
      ]} gravar={async (v) => {
        if (String(v.fim) <= String(v.inicio)) throw new Error('O fim tem de ser depois do início.')
        const dados = { titulo: v.titulo, data: v.data, tipo: v.tipo, inicio: v.inicio, fim: v.fim } as Bloco
        if (id && bloco.serie) await (todos ? alterarSeguintes(bloco as Bloco, dados) : alterar('blocos', id, dados))
        else await gravarBloco(id, dados, v.repete as RepeteBloco, v.ate as string)
      }} apagar={id ? () => (todos ? apagarSeguintes(bloco as Bloco) : apagar('blocos', id)) : undefined} />
    </Folha>
  )
}

function Passos({ data, prefixo, passos }: { data: string; prefixo: string; passos: string[] }) {
  const diario = useDiario(data)
  return (
    <ul className="lista">{passos.map((p, i) => {
      const chave = `${prefixo}${i}`
      const feito = diario.get(chave)?.numero === 1
      return <li key={chave}><Visto feito={feito} rotulo={p} mudar={() => guardarDiario(data, chave, { numero: feito ? 0 : 1 })} /><span className={feito ? 'feito' : ''}>{p}</span></li>
    })}</ul>
  )
}

export function Dia({ data, mudar }: { data: string; mudar: (d: string) => void }) {
  const tarefas = useVivos('tarefas')
  const blocos = useLiveQuery(() => db.blocos.where('data').equals(data).filter((b) => !b.deletedAt).sortBy('inicio'), [data]) ?? []
  const rotina = useDefinicao<Rotina>('rotina', ROTINA_BASE)
  const [bloco, setBloco] = useState<(Partial<Bloco> & { data: string }) | null>(null)
  const [nova, setNova] = useState(false)
  const sug = resumoDoDia(tarefas, data).sugestoes.map((t) => t.titulo)
  const amanha = somarDias(data, 1)
  const sugAmanha = resumoDoDia(tarefas, amanha).sugestoes.map((t) => t.titulo)
  const feitas = tarefas.filter((t) => t.estado === 'Feita' && concluidaEm(t) === data).sort(porPrazo)
  // As concluídas neste dia passam para a lista do que foi feito.
  const doDia = tarefas.filter((t) => t.prazo === data && !feitas.includes(t)).sort(porPrazo)
  const atrasadas = data === hoje() ? abertas(tarefas).filter((t) => t.prazo && t.prazo < data).sort((a, b) => b.prazo.localeCompare(a.prazo)) : []
  return (
    <>
      <Cabeca titulo={data === hoje() ? 'Hoje' : dataLonga(data)} sub={data === hoje() ? dataLonga(data) : undefined}>
        <button className="bt icone" aria-label="Dia anterior" onClick={() => mudar(somarDias(data, -1))}><Icone nome="esquerda" /></button>
        {data !== hoje() && <button className="bt" onClick={() => mudar(hoje())}>Hoje</button>}
        <button className="bt icone" aria-label="Dia seguinte" onClick={() => mudar(somarDias(data, 1))}><Icone nome="direita" /></button>
        <button className="bt ouro" onClick={() => setNova(true)}><Icone nome="mais" />Tarefa</button>
      </Cabeca>
      <div className="grelha g3">
        <div className="lado">
          <Cartao titulo="3 prioridades" icone="alvo"><Prioridades data={data} sugestoes={sug} /></Cartao>
          <Cartao titulo="Manhã, 5 min"><Passos data={data} prefixo="manha" passos={rotina.manha} /></Cartao>
        </div>
        <div className="lado">
          <Cartao titulo="Blocos do dia" icone="relogio" lado={<button className="bt mini" onClick={() => setBloco({ data })}><Icone nome="mais" tamanho={16} />Bloco</button>}>
            {blocos.length ? <ul className="lista">{blocos.map((b) => (
              <li key={b.id}><button className="toque" onClick={() => setBloco(b)}><strong>{b.titulo}</strong><span className="numero">{b.inicio} – {b.fim} · {b.tipo}{b.serie && ' · repete'}</span></button></li>
            ))}</ul> : <Vazio desenho="rebento" texto="Dia livre. Marca um bloco para o que não pode falhar." />}
          </Cartao>
          <Cartao titulo="Tarefas deste dia"><ListaTarefas tarefas={doDia} vazio={feitas.some((t) => t.prazo === data) ? 'Tudo o que era para este dia está feito.' : 'Nenhum prazo neste dia.'} /></Cartao>
          {atrasadas.length > 0 && <Cartao titulo="Atrasadas" lado={<a className="nota" href="#/planeador/tarefas">Ver {atrasadas.length}</a>}><ListaTarefas tarefas={atrasadas.slice(0, 4)} vazio="" /></Cartao>}
          {feitas.length > 0 && <Cartao titulo={data === hoje() ? 'Feito hoje' : 'Feito neste dia'} lado={<span className="nota">{feitas.length}</span>}><ListaTarefas tarefas={feitas} vazio="" /></Cartao>}
        </div>
        <div className="lado">
          {data <= hoje() && <Foco data={data} />}
          <Cartao titulo="Hábitos"><ListaHabitos data={data} /></Cartao>
          <Cartao titulo="Fecho, 10 min">
            <Passos data={data} prefixo="fecho" passos={rotina.fecho} />
            <h2 style={{ margin: '16px 0 10px' }}>Prioridades de amanhã</h2>
            <Prioridades data={amanha} sugestoes={sugAmanha} />
          </Cartao>
        </div>
      </div>
      {bloco && <EditarBloco bloco={bloco} fechar={() => setBloco(null)} />}
      {nova && <EditarTarefa tarefa={{ prazo: data }} fechar={() => setNova(false)} />}
    </>
  )
}
