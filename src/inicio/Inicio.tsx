import { useState } from 'react'
import { copiaAtrasada, diasSemCopia } from '../base/copia'
import { dataCurta, dataLonga, diasDaSemana, faltam, hoje, nomeMes, somarDias } from '../base/datas'
import { useMetas } from '../base/metas'
import { eur, pct } from '../base/numeros'
import type { Tarefa } from '../base/tipos'
import { useDiario } from '../base/useDiario'
import { patrimonio, totais, ultimoPatrimonio } from '../financas/calculo'
import { DespesaRapida } from '../financas/Movimentos'
import { useFinancas } from '../financas/useFinancas'
import { CHAVES, Prioridades } from '../planeador/Prioridades'
import { areasDe } from '../planeador/Objetivos'
import { useTreinosPorDia } from '../planeador/RegistoSemanal'
import { resumoDoDia } from '../planeador/regras'
import { EditarTarefa, ListaTarefas } from '../planeador/Tarefas'
import { useFontes } from '../planeador/useFontes'
import { Agua, Sono } from '../saude/SonoAgua'
import { iniciarTreino } from '../saude/Treinos'
import { Icone, type NomeIcone } from '../ui/icones'
import { Anel, Barra, Cabeca, Cartao, useVivos, Vazio } from '../ui/ui'
import { foiVisitada, paisesVisitados } from '../viagens/regras'
import { AnelDia } from './AnelDia'
import { DatasAChegar } from './Datas'
import { Frase } from './Frase'
import './inicio.css'

const Entrada = ({ area, nome, icone, valor, nota }: { area: string; nome: string; icone: NomeIcone; valor: string; nota: string }) => (
  <a className="cartao entrada-area" href={`#/${area}`} data-area={area}><span className="linha entre"><h2>{nome}</h2><Icone nome={icone} tamanho={22} /></span><strong className="valor">{valor}</strong><span className="nota">{nota}</span></a>
)

function Hoje({ tarefas, dia }: { tarefas: Tarefa[]; dia: string }) {
  const r = resumoDoDia(tarefas, dia)
  const ontem = useDiario(somarDias(dia, -1))
  const porFazer = CHAVES.flatMap((c) => { const d = ontem.get(c); return d?.texto && d.numero !== 1 ? [d.texto] : [] })
  const frases = [
    r.atrasadas.length > 0 && `${r.atrasadas.length} ${r.atrasadas.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}`,
    r.proximas.length > 0 && `${r.proximas.length} ${r.proximas.length === 1 ? 'prazo' : 'prazos'} nos próximos 7 dias`,
  ].filter(Boolean)
  // O que ficou de ontem vem à frente das outras sugestões.
  const sugestoes = [...new Set([...porFazer, ...r.sugestoes.map((t) => t.titulo)])].slice(0, 3)
  return (
    <Cartao titulo="Resumo de hoje" icone="alvo" area="planeador" lado={<a className="nota" href="#/planeador/dia">Abrir dia</a>}>
      <p style={{ marginBottom: 14 }}>{frases.length ? `${frases.join(' e ')}.` : 'Sem atrasos nem prazos esta semana.'}{porFazer.length > 0 && ` De ontem ficou por fazer: ${porFazer.join(', ')}.`}</p>
      <Prioridades data={dia} sugestoes={sugestoes} />
      {r.proximas.length > 0 && <><h2 style={{ margin: '18px 0 8px' }}>Prazos próximos</h2><ListaTarefas tarefas={r.proximas.slice(0, 5)} vazio="" /></>}
    </Cartao>
  )
}

export function Inicio() {
  const dia = hoje()
  const mes = dia.slice(0, 7)
  const f = useFinancas()
  const fontes = useFontes()
  const metas = useMetas()
  const tarefas = useVivos('tarefas')
  const treinos = useVivos('treinos')
  const viagens = useVivos('viagens')
  const objetivos = useVivos('objetivos').filter((o) => o.trimestre === 0)
  const contar = useTreinosPorDia()
  const [novo, setNovo] = useState<'' | 'despesa' | 'tarefa'>('')
  const semana = contar(diasDaSemana(dia))
  const nTreinos = semana.ginasio + semana.cardio
  const t = totais(f, mes)
  const p = ultimoPatrimonio(f)
  const antes = p ? patrimonio(f, somarDias(`${p.mes}-01`, -1).slice(0, 7)) : null
  const proxima = viagens.filter((v) => v.inicio && !foiVisitada(v, dia)).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
  const abertas = tarefas.filter((x) => x.estado !== 'Feita').length
  const temDados = tarefas.length + f.movimentos.length + treinos.length + viagens.length > 0
  const nPaises = paisesVisitados(viagens, dia).size
  const nDia = Number(dia.slice(8))
  return (
    <>
      <Cabeca titulo={dataLonga(dia)}><button className="bt" onClick={() => setNovo('tarefa')}><Icone nome="mais" />Tarefa</button><button className="bt ouro" onClick={() => setNovo('despesa')}><Icone nome="mais" />Despesa</button>
        <a className="bt icone so-movel" href="#/definicoes" aria-label="Definições"><Icone nome="definicoes" /></a></Cabeca>
      {!temDados && <div className="aviso"><span>A app ainda está vazia. Importa os teus dados para começar.</span><a className="bt mini" href="#/definicoes">Importar</a></div>}
      {temDados && copiaAtrasada() && <div className="aviso"><span>{diasSemCopia() === null ? 'Ainda não exportaste os dados deste aparelho.' : 'Há 7 dias ou mais que não exportas neste aparelho.'}</span><a className="bt mini" href="#/definicoes">Exportar</a></div>}
      {temDados && nDia >= 5 && nDia <= 9 && <div className="aviso"><span>É altura da revisão do mês.</span><a className="bt mini" href="#/planeador/revisao">Fazer revisão</a></div>}
      <Frase />
      <div className="entradas">
        <Entrada area="planeador" nome="Planeador" icone="planeador" valor={String(abertas)} nota={abertas === 1 ? 'tarefa por fazer' : 'tarefas por fazer'} />
        <Entrada area="saude" nome="Saúde" icone="saude" valor={`${nTreinos} de ${metas.treinosAlvo}`} nota="treinos esta semana" />
        <Entrada area="financas" nome="Finanças" icone="financas" valor={eur(p?.valor, 0)} nota={p ? `património, ${nomeMes(p.mes).toLowerCase()}` : 'património'} />
        <Entrada area="viagens" nome="Viagens" icone="viagens" valor={String(nPaises)} nota={nPaises === 1 ? 'país visitado' : 'países visitados'} />
      </div>
      <div className="grelha g2" style={{ marginBottom: 16 }}><AnelDia /><DatasAChegar /></div>
      <div className="grelha g3">
        <Hoje tarefas={tarefas} dia={dia} />
        <div className="lado" data-area="saude">
          <Sono data={dia} /><Agua data={dia} />
          <Cartao titulo="Treinos" icone="haltere" lado={<button className="bt mini" onClick={() => iniciarTreino(null, treinos)}>{treinos.some((x) => !x.fim) ? 'Continuar' : 'Iniciar'}</button>}><Barra valor={nTreinos / metas.treinosAlvo} /><p className="nota" style={{ marginTop: 8 }}>{nTreinos} esta semana, mínimo {metas.treinosMin}</p></Cartao>
        </div>
        <div className="lado">
          <Cartao titulo="Objetivos 2027" icone="alvo" area="planeador" lado={<a className="nota" href="#/planeador/objetivos">Ver todos</a>}>
            {objetivos.length ? <div className="aneis">{areasDe(objetivos, fontes).map((a) => <a key={a.area} href="#/planeador/objetivos"><Anel valor={a.media} rotulo={`${a.area}: ${Math.round(a.media * 100)} %`} /><span>{a.area}</span></a>)}</div> : <Vazio texto="Ainda sem objetivos." />}
          </Cartao>
          <Cartao titulo={nomeMes(mes)} icone="financas" area="financas" lado={<a className="nota" href="#/financas">Abrir</a>}>
            <table className="tabela"><tbody>
              <tr><td>Receitas</td><td className="d">{eur(t.receitas)}</td></tr><tr><td>Despesas</td><td className="d">{eur(t.despesas)}</td></tr><tr><td>Investido</td><td className="d">{eur(t.investido)}</td></tr><tr><td>Taxa de poupança</td><td className="d">{pct(t.taxa)}</td></tr>
              {p && antes !== null && <tr><td>Património em {nomeMes(p.mes).split(' ')[0]!.toLowerCase()}, no mês</td><td className={`d ${p.valor >= antes ? 'bom' : 'mau'}`}>{p.valor >= antes ? '+' : ''}{eur(p.valor - antes)}</td></tr>}
            </tbody></table>
          </Cartao>
          <Cartao titulo="Próxima viagem" icone="viagens" area="viagens" para={proxima ? `viagens/${proxima.id}` : 'viagens'}>
            {proxima ? <><p className="valor">{proxima.nome}</p><p className="nota">{dataCurta(proxima.inicio)}, {proxima.inicio > dia ? faltam(proxima.inicio) : 'a decorrer'}</p></> : <p className="nota">Sem viagens marcadas.</p>}
          </Cartao>
        </div>
      </div>
      {novo === 'despesa' && <DespesaRapida fechar={() => setNovo('')} />}
      {novo === 'tarefa' && <EditarTarefa tarefa={{}} fechar={() => setNovo('')} />}
    </>
  )
}
