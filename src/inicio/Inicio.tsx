import { useMemo, useState } from 'react'
import { copiaAtrasada, diasSemCopia } from '../base/copia'
import { useConta } from '../base/nuvem'
import { dataCurta, dataLonga, diasDaSemana, faltam, hoje, nomeMes, somarDias } from '../base/datas'
import { useHistorico } from '../base/historico'
import { useDefinicao, useMetas } from '../base/metas'
import { eur, pct } from '../base/numeros'
import type { Tarefa } from '../base/tipos'
import { useDiario } from '../base/useDiario'
import { patrimonio, totais, ultimoPatrimonio } from '../financas/calculo'
import { DespesaRapida } from '../financas/Movimentos'
import { useFinancas } from '../financas/useFinancas'
import { Foco } from '../planeador/Foco'
import { CHAVES, Prioridades } from '../planeador/Prioridades'
import { areasDe } from '../planeador/Objetivos'
import { useTreinosPorDia } from '../planeador/RegistoSemanal'
import { resumoDoDia } from '../planeador/regras'
import { EditarTarefa, ListaTarefas } from '../planeador/Tarefas'
import { useFontes } from '../planeador/useFontes'
import { Ladrilhos } from '../saude/Ladrilhos'
import { Agua, Sono } from '../saude/SonoAgua'
import { iniciarTreino } from '../saude/Treinos'
import { useDiasTreino, useFolgas, useHabitos } from '../saude/useHabitos'
import { Icone, type NomeIcone } from '../ui/icones'
import { Anel, Barra, Cartao, useAgora, useVivos, Vazio } from '../ui/ui'
import { foiVisitada, paisesVisitados } from '../viagens/regras'
import { FaixaAno, usePontos } from '../vida/Ano'
import { EscolherHumor } from '../vida/Humor'
import { AnelDia } from './AnelDia'
import { ASeguir } from './ASeguir'
import { conselhoSono } from './conselho'
import { DatasAChegar } from './Datas'
import { Desafio } from './Desafio'
import { partesDoDia, percentagem } from './dia'
import { Frase } from './Frase'
import { LinhaDoDia } from './LinhaDoDia'
import { Paisagem } from './Paisagem'
import { ceuDe, diasSeguidos, frasePontos, saudacao } from './pontos'
import './inicio.css'

const Entrada = ({ area, nome, icone, valor, nota }: { area: string; nome: string; icone: NomeIcone; valor: string; nota: string }) => (
  <a className="cartao entrada-area" href={`#/${area}`} data-area={area}><span className="linha entre"><h2>{nome}</h2><Icone nome={icone} tamanho={22} /></span><strong className="valor">{valor}</strong><span className="nota">{nota}</span></a>
)

function Hoje({ tarefas, dia }: { tarefas: Tarefa[]; dia: string }) {
  const r = resumoDoDia(tarefas, dia)
  const ontem = useDiario(somarDias(dia, -1))
  const jaFeitas = new Set(tarefas.filter((t) => t.estado === 'Feita').map((t) => t.id))
  const porFazer = CHAVES.flatMap((c) => { const d = ontem.get(c); return d?.texto && d.numero !== 1 && !jaFeitas.has(d.tarefaId ?? '') ? [d.texto] : [] })
  const frases = [
    r.atrasadas.length > 0 && `${r.atrasadas.length} ${r.atrasadas.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}`,
    r.proximas.length > 0 && `${r.proximas.length} ${r.proximas.length === 1 ? 'prazo' : 'prazos'} nos próximos 7 dias`,
  ].filter(Boolean)
  // O que ficou de ontem vem à frente das outras sugestões.
  const sugestoes = [...new Set([...porFazer, ...r.sugestoes.map((t) => t.titulo)])].slice(0, 3)
  return (
    <Cartao titulo="Top 3 de hoje" icone="lista" area="planeador" lado={<a className="nota" href="#/planeador/dia">Abrir dia</a>}>
      <p style={{ marginBottom: 16 }}>{frases.length ? `${frases.join(' e ')}.` : 'Sem atrasos nem prazos esta semana.'}{porFazer.length > 0 && ` De ontem ficou por fazer: ${porFazer.join(', ')}.`}</p>
      <Prioridades data={dia} sugestoes={sugestoes} />
      {r.proximas.length > 0 && <><h2 style={{ margin: '18px 0 8px' }}>Prazos próximos</h2><ListaTarefas tarefas={r.proximas.slice(0, 5)} vazio="" /></>}
    </Cartao>
  )
}

export function Inicio() {
  const agora = useAgora(true, 60_000)
  const hora = new Date(agora).getHours()
  const dia = hoje()
  const mes = dia.slice(0, 7)
  const f = useFinancas()
  const fontes = useFontes()
  const metas = useMetas()
  const nome = useDefinicao('nome', '')
  const tarefas = useVivos('tarefas')
  const treinos = useVivos('treinos')
  const viagens = useVivos('viagens')
  const todosHabitos = useVivos('habitos')
  const objetivos = useVivos('objetivos').filter((o) => o.trimestre === 0)
  const contar = useTreinosPorDia()
  const diario = useDiario(dia)
  const itens = useHabitos(dia)
  const treinou = useDiasTreino()
  const folgas = useFolgas()
  const antes = usePontos()
  const historico = useHistorico()
  const conselho = useMemo(() => conselhoSono(historico.antes, todosHabitos, metas.sono), [historico.antes, todosHabitos, metas.sono])
  const [novo, setNovo] = useState<'' | 'despesa' | 'tarefa'>('')
  const semana = contar(diasDaSemana(dia))
  const nTreinos = semana.ginasio + semana.cardio
  const contam = itens.filter((x) => !x.h.evitar && !x.livre)
  const partes = partesDoDia({
    dia, tarefas,
    prioridades: CHAVES.map((c) => ({ texto: diario.get(c)?.texto ?? '', feito: diario.get(c)?.numero === 1, tarefaId: diario.get(c)?.tarefaId })),
    habitos: [contam.filter((x) => !x.h.ligacao && x.feito).length, contam.filter((x) => !x.h.ligacao).length],
    copos: diario.get('agua')?.numero ?? 0, metaCopos: metas.copos, sono: diario.get('sono')?.numero, metaSono: metas.sono,
    treinouHoje: treinou.has(dia), treinosSemana: nTreinos, alvoTreinos: metas.treinosAlvo,
  })
  const pontos = percentagem(partes)
  const faltamCoisas = partes.reduce((s, x) => s + (x.nome === 'Tarefas' || x.nome === 'Hábitos' ? x.total - x.feito : x.feito < x.total ? 1 : 0), 0)
  const seguidos = diasSeguidos(new Map(antes).set(dia, pontos), dia, folgas)
  const t = totais(f, mes)
  const p = ultimoPatrimonio(f)
  const pAntes = p ? patrimonio(f, somarDias(`${p.mes}-01`, -1).slice(0, 7)) : null
  const proxima = viagens.filter((v) => v.inicio && !foiVisitada(v, dia)).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
  const abertas = tarefas.filter((x) => x.estado !== 'Feita').length
  const temDados = tarefas.length + f.movimentos.length + treinos.length + viagens.length + todosHabitos.length > 0
  const { conta } = useConta()
  const nPaises = paisesVisitados(viagens, dia).size
  const nDia = Number(dia.slice(8))
  return (
    <>
      <Paisagem ceu={ceuDe(hora)} completo={pontos >= 100} plantas={contam.slice(0, 16).map((x) => ({ id: x.h.id, cor: x.cor, fase: x.feito ? 2 : x.progresso > 0 ? 1 : 0 }))}>
        <div><h1>{saudacao(hora)}{nome && `, ${nome}`}</h1><p>{dataLonga(dia)}. {frasePontos(pontos, faltamCoisas)}</p></div>
        <div className="paisagem-fichas">{seguidos > 0 && <span><Icone nome="chama" tamanho={16} />{seguidos} {seguidos === 1 ? 'dia' : 'dias'}</span>}<span><Icone nome="flor" tamanho={16} />{contam.filter((x) => x.feito).length} de {contam.length} em flor</span></div>
      </Paisagem>
      {!temDados && !conta && <div className="aviso"><span>A app ainda está vazia. Entra na tua conta ou importa os teus dados.</span><a className="bt mini" href="#/definicoes">Começar</a></div>}
      {temDados && copiaAtrasada() && <div className="aviso"><span>{diasSemCopia() === null ? 'Ainda não exportaste os dados deste aparelho.' : 'Há 7 dias ou mais que não exportas neste aparelho.'}</span><a className="bt mini" href="#/definicoes">Exportar</a></div>}
      {temDados && nDia >= 5 && nDia <= 9 && <div className="aviso"><span>É altura da revisão do mês.</span><a className="bt mini" href="#/planeador/revisao">Fazer revisão</a></div>}
      <div className="inicio-topo"><Frase /><div className="acoes"><button className="bt" onClick={() => setNovo('tarefa')}><Icone nome="mais" />Tarefa</button><button className="bt" onClick={() => setNovo('despesa')}><Icone nome="mais" />Despesa</button></div></div>
      <AnelDia partes={partes} pontos={pontos} conselho={conselho} />
      <div className="grelha inicio-grelha">
        <div className="lado">
          <Ladrilhos itens={itens} data={dia} />
          <div className="mosaico-objetos" data-area="saude"><Agua data={dia} /><Sono data={dia} /></div>
          <Foco data={dia} />
          <LinhaDoDia data={dia} agora={agora} />
          <Cartao titulo="Como te sentes?" lado={<a className="nota" href="#/diario">Diário</a>}><EscolherHumor data={dia} /></Cartao>
        </div>
        <div className="lado">
          <Hoje tarefas={tarefas} dia={dia} />
          <ASeguir itens={itens} data={dia} />
          <Desafio />
        </div>
      </div>
      <Cartao className="cartao-ano"><FaixaAno pontos={antes} hojeP={pontos} /></Cartao>
      <div className="entradas">
        <Entrada area="planeador" nome="Planeador" icone="planeador" valor={String(abertas)} nota={abertas === 1 ? 'tarefa por fazer' : 'tarefas por fazer'} />
        <Entrada area="saude" nome="Saúde" icone="saude" valor={`${nTreinos} de ${metas.treinosAlvo}`} nota="treinos esta semana" />
        <Entrada area="financas" nome="Finanças" icone="financas" valor={eur(p?.valor, 0)} nota={p ? `património, ${nomeMes(p.mes).toLowerCase()}` : 'património'} />
        <Entrada area="viagens" nome="Viagens" icone="viagens" valor={String(nPaises)} nota={nPaises === 1 ? 'país visitado' : 'países visitados'} />
      </div>
      <div className="grelha g3">
        <DatasAChegar />
        <div className="lado">
          <Cartao titulo={nomeMes(mes)} icone="financas" area="financas" lado={<a className="nota" href="#/financas">Abrir</a>}>
            <table className="tabela"><tbody>
              <tr><td>Receitas</td><td className="d">{eur(t.receitas)}</td></tr><tr><td>Despesas</td><td className="d">{eur(t.despesas)}</td></tr><tr><td>Investido</td><td className="d">{eur(t.investido)}</td></tr><tr><td>Taxa de poupança</td><td className="d">{pct(t.taxa)}</td></tr>
              {p && pAntes !== null && <tr><td>Património em {nomeMes(p.mes).split(' ')[0]!.toLowerCase()}, no mês</td><td className={`d ${p.valor >= pAntes ? 'bom' : 'mau'}`}>{p.valor >= pAntes ? '+' : ''}{eur(p.valor - pAntes)}</td></tr>}
            </tbody></table>
          </Cartao>
          <Cartao titulo="Treinos" icone="haltere" area="saude" lado={<button className="bt mini" onClick={() => iniciarTreino(null, treinos)}>{treinos.some((x) => !x.fim) ? 'Continuar' : 'Iniciar'}</button>}><Barra valor={nTreinos / metas.treinosAlvo} /><p className="nota" style={{ marginTop: 8 }}>{nTreinos} esta semana, mínimo {metas.treinosMin}</p></Cartao>
        </div>
        <div className="lado">
          <Cartao titulo="Objetivos 2027" icone="alvo" area="planeador" lado={<a className="nota" href="#/planeador/objetivos">Ver todos</a>}>
            {objetivos.length ? <div className="aneis">{areasDe(objetivos, fontes).map((a) => <a key={a.area} href="#/planeador/objetivos"><Anel valor={a.media} rotulo={`${a.area}: ${Math.round(a.media * 100)} %`} /><span>{a.area}</span></a>)}</div> : <Vazio desenho="montanha" texto="Escolhe o primeiro objetivo do ano." />}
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
