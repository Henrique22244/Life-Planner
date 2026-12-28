import { deIso, diasDoMes, hoje, iso, somarDias } from '../base/datas'
import { alterar, apagar, criar, db, guardarDiario } from '../base/db'
import type { Diario, Passo, Repete, Tarefa } from '../base/tipos'
import { uuidDe } from '../base/uuid'

export const REPETICOES: [Repete, string][] = [['', 'Não se repete'], ['dia', 'Todos os dias'], ['uteis', 'Dias úteis'], ['semana', 'Todas as semanas'], ['quinzena', 'De 2 em 2 semanas'], ['mes', 'Todos os meses'], ['ano', 'Todos os anos']]

export function avancar(data: string, repete: Repete, diaMes: number): string {
  if (repete === 'mes' || repete === 'ano') {
    const n = Number(data.slice(0, 4)) * 12 + Number(data.slice(5, 7)) - 1 + (repete === 'mes' ? 1 : 12)
    const dias = diasDoMes(`${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`)
    return dias[Math.min(diaMes, dias.length) - 1]!
  }
  let d = somarDias(data, { dia: 1, uteis: 1, semana: 7, quinzena: 14, '': 1 }[repete])
  while (repete === 'uteis' && deIso(d).getDay() % 6 === 0) d = somarDias(d, 1)
  return d
}

/** A data seguinte da repetição, sempre depois de hoje: as que ficaram para trás não se acumulam. */
export function proximoPrazo(t: Pick<Tarefa, 'prazo' | 'repete' | 'diaMes'>, dia: string): string {
  const diaMes = t.diaMes ?? Number(t.prazo.slice(8))
  let d = t.prazo
  do d = avancar(d, t.repete ?? '', diaMes); while (d <= dia)
  return d
}

/** Uma subtarefa por linha; as que já existiam mantêm o visto. */
export function lerPassos(texto: string, antes: Passo[] = []): Passo[] {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => ({ texto: l, feito: antes.some((p) => p.texto === l && p.feito) }))
}

const essencial = (t: Tarefa) => JSON.stringify([t.titulo, t.categoria, t.prioridade, t.notas, t.repete, (t.passos ?? []).map((p) => p.texto)])

/** Dia em que uma tarefa feita foi concluída. As antigas não o guardavam: usa-se a última alteração. */
export const concluidaEm = (t: Tarefa) => t.feitaEm || iso(new Date(t.updatedAt))

/** Guarda uma prioridade. Se o texto for o título de uma tarefa por fazer, ficam ligadas. */
export async function guardarPrioridade(data: string, chave: string, texto: string, feito: boolean) {
  const igual = (s: string) => s.trim().toLocaleLowerCase('pt')
  const tarefa = texto.trim() ? (await db.tarefas.toArray()).find((t) => !t.deletedAt && t.estado !== 'Feita' && igual(t.titulo) === igual(texto)) : undefined
  await guardarDiario(data, chave, { texto: texto.trim(), numero: !tarefa && feito && texto.trim() ? 1 : 0, tarefaId: tarefa?.id })
}

/** Marca ou desmarca uma prioridade e, se estiver ligada, a tarefa também. */
export async function marcarPrioridade(p: Diario, feito: boolean) {
  await guardarDiario(p.data, p.chave, { texto: p.texto, numero: feito ? 1 : 0, tarefaId: p.tarefaId })
  const t = p.tarefaId ? await db.tarefas.get(p.tarefaId) : undefined
  if (t && !t.deletedAt && (t.estado === 'Feita') !== feito) await alterarTarefa(t.id, { estado: feito ? 'Feita' : 'Por fazer' })
}

/** As prioridades de hoje em diante acompanham a tarefa. As de dias passados ficam como estavam. */
async function acompanharPrioridades(t: Tarefa) {
  const feita = t.estado === 'Feita' ? 1 : 0
  for (const d of await db.diario.where('data').aboveOrEqual(hoje()).toArray()) {
    if (d.tarefaId === t.id && !d.deletedAt && (d.numero !== feita || d.texto !== t.titulo)) await alterar('diario', d.id, { numero: feita, texto: t.titulo })
  }
}

/**
 * Altera uma tarefa. Concluir uma que se repete cria a seguinte, e devolve a data dela; o id calcula-se
 * a partir desta, por isso concluir nos dois aparelhos não a duplica. Desfazer retira-a, se ainda estiver intacta.
 */
export function alterarTarefa(id: string, mudancas: Partial<Tarefa>): Promise<string> {
  return db.transaction('rw', db.tarefas, db.diario, async () => {
    const antes = await db.tarefas.get(id)
    if (!antes) return ''
    const estado = mudancas.estado ?? antes.estado
    const feitaEm = estado !== 'Feita' ? '' : antes.estado === 'Feita' ? concluidaEm(antes) : hoje()
    await alterar('tarefas', id, { ...mudancas, feitaEm })
    const t = (await db.tarefas.get(id))!
    const mudou = (antes.estado === 'Feita') !== (t.estado === 'Feita')
    if (mudou || antes.titulo !== t.titulo) await acompanharPrioridades(t)
    if (!t.repete || !t.prazo || !mudou) return ''
    const chave = `seguinte:${id}`
    const seguinte = await db.tarefas.get(uuidDe(`tarefas:${chave}`))
    const existe = seguinte && !seguinte.deletedAt
    if (t.estado !== 'Feita') {
      if (existe && seguinte.estado === 'Por fazer' && essencial(seguinte) === essencial(t) && !seguinte.passos?.some((p) => p.feito)) await apagar('tarefas', seguinte.id)
      return ''
    }
    if (existe) return ''
    const prazo = proximoPrazo(t, hoje())
    await criar('tarefas', {
      titulo: t.titulo, prazo, prioridade: t.prioridade, categoria: t.categoria, estado: 'Por fazer', notas: t.notas,
      repete: t.repete, diaMes: t.diaMes ?? Number(t.prazo.slice(8)), passos: (t.passos ?? []).map((p) => ({ ...p, feito: false })),
    }, chave)
    return prazo
  })
}
