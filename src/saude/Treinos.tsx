import { useState } from 'react'
import { dataLonga, faltam } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { lerNumero, num } from '../base/numeros'
import type { ItemPlano, Plano, Treino } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, ir, useVivos, Vazio } from '../ui/ui'
import { diaTreino, itemDoPlano, segundos, seriesValidas, terminados, volume } from './calculo'
import { Miniatura } from './Execucao'
import { Escolher, useBiblioteca } from './Exercicios'
import './treino.css'

const minutos = (t: Treino) => `${Math.round(segundos(t, 0) / 60)} min`
const NA_FILA = 5

export async function iniciarTreino(plano: Plano | null, treinos: Treino[]) {
  const aDecorrer = treinos.find((t) => !t.fim)
  if (!aDecorrer) {
    await criar('treinos', {
      nome: plano?.nome ?? 'Treino livre', planoId: plano?.id ?? '', inicio: new Date().toISOString(), fim: '', notas: '',
      itens: plano?.itens.map((i) => itemDoPlano(i, treinos)) ?? [],
    })
  }
  ir('saude/treino')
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
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="linha"><button type="button" className="bt ouro cresce" onClick={guardar}>Guardar plano</button>
          {plano && <button type="button" className="bt perigo" onClick={async () => { if (!confirma) return setConfirma(true); await apagar('planos', plano.id); fechar() }}>{confirma ? 'Confirmar' : 'Apagar'}</button>}</div>
      </div>
    </Folha>
  )
}

export function VerTreino({ treino, fechar }: { treino: Treino; fechar: () => void }) {
  const bib = useBiblioteca()
  const [confirma, setConfirma] = useState(false)
  return (
    <Folha titulo={treino.nome} fechar={fechar}>
      <p className="nota">{dataLonga(diaTreino(treino))} · {minutos(treino)} · {num(volume(treino), 0)} kg</p>
      <ul className="lista" style={{ margin: '14px 0' }}>{treino.itens.map((i, k) => (
        <li key={k}><Miniatura exercicio={bib.get(i.exercicioId)} /><div className="toque"><strong>{bib.get(i.exercicioId)?.nome ?? 'Exercício apagado'}</strong><span>{seriesValidas(i).map((s) => `${num(s.kg)} kg × ${s.reps}`).join(' · ') || 'Só aquecimento'}</span></div></li>
      ))}</ul>
      <button className="bt perigo" onClick={async () => { if (!confirma) return setConfirma(true); await apagar('treinos', treino.id); fechar() }}>{confirma ? 'Confirmar' : 'Apagar treino'}</button>
    </Folha>
  )
}

export function Treinos() {
  const treinos = useVivos('treinos')
  const planos = [...useVivos('planos')].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))
  const bib = useBiblioteca()
  const [plano, setPlano] = useState<Plano | null | undefined>(undefined)
  const [ver, setVer] = useState<Treino | null>(null)
  const aDecorrer = treinos.find((t) => !t.fim)
  const feitos = terminados(treinos)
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
            <li key={t.id}><button className="toque" onClick={() => setVer(t)}><strong>{t.nome}</strong><span>{dataLonga(diaTreino(t))} · {minutos(t)} · {num(volume(t), 0)} kg</span></button></li>
          ))}</ul> : <Vazio desenho="montanha" texto="O teu primeiro treino terminado fica guardado aqui." />}
        </Cartao>
      </div>
      {plano !== undefined && <EditarPlano plano={plano} fechar={() => setPlano(undefined)} />}
      {ver && <VerTreino treino={ver} fechar={() => setVer(null)} />}
    </>
  )
}
