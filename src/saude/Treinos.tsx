import { useState } from 'react'
import { dataLonga, faltam } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { lerNumero, num } from '../base/numeros'
import type { ItemPlano, Plano, Treino } from '../base/tipos'
import { Icone } from '../ui/icones'
import { avisar, type Campo, Cabeca, Cartao, Folha, Formulario, ir, useVivos, Vazio } from '../ui/ui'
import { acertarTempo, diaTreino, horaTreino, itemDoPlano, itensDoTreino, minutosTreino, repetirItem, segundos, seriesValidas, terminados, volume } from './calculo'
import { Miniatura } from './Execucao'
import { Escolher, useBiblioteca } from './Exercicios'
import './treino.css'

const minutos = (t: Treino) => `${Math.round(segundos(t, 0) / 60)} min`
const NA_FILA = 5

async function comecar(dados: Pick<Treino, 'nome' | 'planoId' | 'itens'>, treinos: Treino[]) {
  if (!treinos.some((t) => !t.fim)) await criar('treinos', { ...dados, inicio: new Date().toISOString(), fim: '', notas: '' })
  ir('saude/treino')
}
export const iniciarTreino = (plano: Plano | null, treinos: Treino[]) =>
  comecar({ nome: plano?.nome ?? 'Treino livre', planoId: plano?.id ?? '', itens: plano?.itens.map((i) => itemDoPlano(i, treinos)) ?? [] }, treinos)
const repetirTreino = (t: Treino, treinos: Treino[]) =>
  comecar({ nome: t.nome, planoId: t.planoId, itens: t.itens.map((i) => repetirItem(i, treinos)) }, treinos)

const QUANDO: Campo[] = [{ n: 'nome', r: 'Nome', obrig: true }, { n: 'data', r: 'Dia', t: 'data', obrig: true, meio: true }, { n: 'hora', r: 'Hora de início', t: 'hora', obrig: true, meio: true }]
const DURACAO: Campo = { n: 'minutos', r: 'Duração (minutos)', t: 'numero', obrig: true }

/** Nome, início e duração de um treino. Sem `comDuracao`, o treino continua a decorrer. */
export function AcertarTreino({ treino, comDuracao, botao, gravar }: {
  treino: Treino; comDuracao: boolean; botao: string; gravar: (m: Pick<Treino, 'nome' | 'inicio' | 'fim'>) => Promise<unknown>
}) {
  // Fixo ao abrir: com o treino a decorrer, o relógio não muda a duração por baixo de quem a está a escrever.
  const [agora] = useState(Date.now)
  const minutos = minutosTreino(treino, agora)
  return <Formulario campos={comDuracao ? [...QUANDO, DURACAO] : QUANDO} botao={botao} inicial={{ nome: treino.nome, data: diaTreino(treino), hora: horaTreino(treino), minutos }}
    gravar={(v) => {
      const tempo = acertarTempo(treino, String(v.data), String(v.hora), comDuracao ? Math.round(Number(v.minutos)) : 1, comDuracao ? agora : Date.now())
      return gravar({ nome: String(v.nome), inicio: tempo.inicio, fim: comDuracao ? tempo.fim : '' })
    }} />
}

export function GuardarPlano({ treino, fechar }: { treino: Treino; fechar: () => void }) {
  return (
    <Folha titulo="Guardar como plano" fechar={fechar}>
      <Formulario campos={[{ n: 'nome', r: 'Nome do plano', obrig: true, dica: 'Ex.: Push' }]} inicial={{ nome: treino.nome === 'Treino livre' ? '' : treino.nome }} botao="Guardar plano" gravar={async (v) => {
        const itens = itensDoTreino(treino)
        if (!itens.length) throw new Error('Este treino só tem aquecimento.')
        const planoId = await criar('planos', { nome: String(v.nome), itens, notas: '' })
        if (!treino.planoId) await alterar('treinos', treino.id, { planoId })
        avisar('Plano guardado')
      }} />
    </Folha>
  )
}

function EditarPlano({ plano, fechar }: { plano: Plano | null; fechar: () => void }) {
  const bib = useBiblioteca()
  const [nome, setNome] = useState(plano?.nome ?? '')
  const [itens, setItens] = useState<ItemPlano[]>(plano?.itens ?? [])
  const [escolher, setEscolher] = useState(false)
  const [erro, setErro] = useState('')
  const [confirma, setConfirma] = useState(false)
  const mudar = (i: number, m: Partial<ItemPlano>) => setItens(itens.map((x, k) => (k === i ? { ...x, ...m } : x)))
  const mover = (i: number, d: number) => { const n = [...itens]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x!); setItens(n) }
  async function guardar() {
    if (!nome.trim()) return setErro('Dá um nome ao plano.')
    if (!itens.length) return setErro('Junta pelo menos um exercício.')
    const dados = { nome: nome.trim(), itens, notas: plano?.notas ?? '' }
    await (plano ? alterar('planos', plano.id, dados) : criar('planos', dados))
    fechar()
  }
  if (escolher) {
    return <Folha titulo="Juntar exercício" fechar={() => setEscolher(false)}><Escolher escolher={(e) => { setItens([...itens, { exercicioId: e.id, series: 3, reps: 10, kg: 0, descanso: 90 }]); setEscolher(false) }} /></Folha>
  }
  return (
    <Folha titulo={plano ? 'Editar plano' : 'Novo plano'} fechar={fechar}>
      <div className="form">
        <label className="campo"><span>Nome</span><input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Peito e tríceps" /></label>
        {itens.map((i, k) => (
          <fieldset key={`${i.exercicioId}${k}`} className="item-plano">
            <div className="linha"><Miniatura exercicio={bib.get(i.exercicioId)} /><strong className="cresce">{bib.get(i.exercicioId)?.nome ?? 'Exercício apagado'}</strong>
              <div className="linha" style={{ gap: 4 }}>
                {k > 0 && <button type="button" className="bt mini icone" aria-label="Subir" onClick={() => mover(k, -1)} style={{ transform: 'rotate(90deg)' }}><Icone nome="esquerda" tamanho={16} /></button>}
                <button type="button" className="bt mini icone" aria-label="Tirar do plano" onClick={() => setItens(itens.filter((_, x) => x !== k))}><Icone nome="fechar" tamanho={16} /></button></div></div>
            <div className="quatro">{([['series', 'Séries'], ['reps', 'Reps'], ['kg', 'kg'], ['descanso', 'Pausa (s)']] as const).map(([c, r]) => (
              <label key={c} className="campo"><span>{r}</span><input inputMode="decimal" defaultValue={String(i[c]).replace('.', ',')} onBlur={(e) => { const n = lerNumero(e.target.value); mudar(k, { [c]: Math.max(c === 'series' ? 1 : 0, c === 'series' ? Math.round(n ?? 1) : (n ?? 0)) }) }} /></label>
            ))}</div>
          </fieldset>
        ))}
        <button type="button" className="bt" onClick={() => setEscolher(true)}><Icone nome="mais" />Juntar exercício</button>
        <p className="nota">As reps e os kg servem para a primeira vez. Depois disso, cada série começa com os valores do último treino.</p>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="linha"><button type="button" className="bt ouro cresce" onClick={guardar}>Guardar plano</button>
          {plano && <button type="button" className="bt perigo" onClick={async () => { if (!confirma) return setConfirma(true); await apagar('planos', plano.id); fechar() }}>{confirma ? 'Confirmar' : 'Apagar'}</button>}</div>
      </div>
    </Folha>
  )
}

function VerTreino({ treino, treinos, fechar }: { treino: Treino; treinos: Treino[]; fechar: () => void }) {
  const bib = useBiblioteca()
  const [confirma, setConfirma] = useState(false)
  const [aberto, setAberto] = useState<'acertar' | 'plano' | null>(null)
  const aDecorrer = treinos.some((t) => !t.fim)
  return (
    <Folha titulo={treino.nome} fechar={fechar}>
      <p className="nota">{dataLonga(diaTreino(treino))}, {horaTreino(treino)} · {minutos(treino)} · {num(volume(treino), 0)} kg</p>
      <ul className="lista" style={{ margin: '14px 0' }}>{treino.itens.map((i, k) => (
        <li key={k}><Miniatura exercicio={bib.get(i.exercicioId)} /><div className="toque"><strong>{bib.get(i.exercicioId)?.nome ?? 'Exercício apagado'}</strong><span>{seriesValidas(i).map((s) => `${num(s.kg)} kg × ${s.reps}`).join(' · ') || 'Só aquecimento'}</span></div></li>
      ))}</ul>
      <div className="pilha">
        <button className="bt ouro" disabled={aDecorrer} onClick={() => repetirTreino(treino, treinos)}>Repetir treino</button>
        {aDecorrer && <p className="nota">Para repetir este, termina primeiro o treino que está a decorrer.</p>}
        <button className="bt" onClick={() => setAberto('acertar')}>Mudar nome, hora ou duração</button>
        <button className="bt" onClick={() => setAberto('plano')}>Guardar como plano</button>
        <button className="bt perigo" onClick={async () => { if (!confirma) return setConfirma(true); await apagar('treinos', treino.id); fechar() }}>{confirma ? 'Confirmar' : 'Apagar treino'}</button>
      </div>
      {aberto === 'acertar' && <Folha titulo="Mudar treino" fechar={() => setAberto(null)}><AcertarTreino treino={treino} comDuracao botao="Guardar" gravar={(m) => alterar('treinos', treino.id, m)} /></Folha>}
      {aberto === 'plano' && <GuardarPlano treino={treino} fechar={() => setAberto(null)} />}
    </Folha>
  )
}

export function Treinos() {
  const treinos = useVivos('treinos')
  const planos = [...useVivos('planos')].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))
  const bib = useBiblioteca()
  const [plano, setPlano] = useState<Plano | null | undefined>(undefined)
  const [verId, setVerId] = useState('')
  const aDecorrer = treinos.find((t) => !t.fim)
  const feitos = terminados(treinos)
  const ver = feitos.find((t) => t.id === verId)
  const ultima = (p: Plano) => feitos.find((t) => t.planoId === p.id)
  return (
    <>
      <Cabeca titulo="Treinos"><button className="bt ouro" onClick={() => iniciarTreino(null, treinos)}>{aDecorrer ? 'Continuar treino' : 'Iniciar treino em branco'}</button></Cabeca>
      <div className="grelha g21">
        <Cartao titulo="Os meus planos" lado={<button className="bt mini" onClick={() => setPlano(null)}><Icone nome="mais" tamanho={16} />Plano</button>}>
          {planos.length ? <ul className="lista">{planos.map((p) => (
            <li key={p.id}><button className="toque" onClick={() => setPlano(p)}><strong>{p.nome}</strong><span>{p.itens.length} {p.itens.length === 1 ? 'exercício' : 'exercícios'}{ultima(p) && ` · ${faltam(diaTreino(ultima(p)!))}`}</span>
              <span className="fila-bonecos">{p.itens.slice(0, NA_FILA).map((i, k) => <Miniatura key={k} exercicio={bib.get(i.exercicioId)} />)}{p.itens.length > NA_FILA && <span>+{p.itens.length - NA_FILA}</span>}</span></button>
              <button className="bt ouro mini" disabled={!!aDecorrer} onClick={() => iniciarTreino(p, treinos)}>Iniciar</button></li>
          ))}</ul> : <Vazio desenho="montanha" texto="Cria um plano para começares o treino com os exercícios já escolhidos." />}
        </Cartao>
        <Cartao titulo="Histórico" lado={<span className="nota">{feitos.length}</span>}>
          {feitos.length ? <ul className="lista">{feitos.slice(0, 40).map((t) => (
            <li key={t.id}><button className="toque" onClick={() => setVerId(t.id)}><strong>{t.nome}</strong><span>{dataLonga(diaTreino(t))} · {minutos(t)} · {num(volume(t), 0)} kg</span></button></li>
          ))}</ul> : <Vazio desenho="montanha" texto="O teu primeiro treino terminado fica guardado aqui." />}
        </Cartao>
      </div>
      {plano !== undefined && <EditarPlano plano={plano} fechar={() => setPlano(undefined)} />}
      {ver && <VerTreino treino={ver} treinos={treinos} fechar={() => setVerId('')} />}
    </>
  )
}
