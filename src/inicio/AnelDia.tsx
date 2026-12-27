import { diasDaSemana, hoje } from '../base/datas'
import { useMetas } from '../base/metas'
import { useDiario } from '../base/useDiario'
import { CHAVES } from '../planeador/Prioridades'
import { useTreinosPorDia } from '../planeador/RegistoSemanal'
import { diaTreino, terminados } from '../saude/calculo'
import { chaveDe } from '../saude/Habitos'
import { Anel, Barra, Cartao, useVivos } from '../ui/ui'
import { partesDoDia, percentagem } from './dia'

export function AnelDia() {
  const dia = hoje()
  const diario = useDiario(dia)
  const metas = useMetas()
  const contar = useTreinosPorDia()
  const tarefas = useVivos('tarefas')
  const habitos = useVivos('habitos').filter((h) => !h.evitar)
  const treinos = terminados(useVivos('treinos'))
  const cardio = useVivos('cardio')
  const semana = contar(diasDaSemana(dia))
  const partes = partesDoDia({
    dia, tarefas,
    prioridades: CHAVES.map((c) => ({ texto: diario.get(c)?.texto ?? '', feito: diario.get(c)?.numero === 1 })),
    habitos: [habitos.filter((h) => diario.get(chaveDe(h))?.numero === 1).length, habitos.length],
    copos: diario.get('agua')?.numero ?? 0, metaCopos: metas.copos,
    sono: diario.get('sono')?.numero, metaSono: metas.sono,
    treinouHoje: treinos.some((t) => diaTreino(t) === dia) || cardio.some((c) => c.data === dia),
    treinosSemana: semana.ginasio + semana.cardio, alvoTreinos: metas.treinosAlvo,
  })
  const p = percentagem(partes)
  return (
    <Cartao titulo="O teu dia" icone="alvo" area="planeador">
      <div className="dia-anel">
        <Anel valor={p / 100} tamanho={132} grossura={13} cor="var(--ouro)" rotulo={`${p} % do dia feito`}>{p} %</Anel>
        <ul>{partes.map((x) => (
          <li key={x.nome}><div className="linha entre"><span>{x.nome}</span><span className="nota numero">{x.feito} de {x.total}</span></div><Barra valor={x.feito / x.total} cor="var(--ouro)" /></li>
        ))}</ul>
      </div>
    </Cartao>
  )
}
