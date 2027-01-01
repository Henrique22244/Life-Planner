import { useEffect, useState } from 'react'
import { alterar, apagar } from '../base/db'
import { duracao, lerNumero, num } from '../base/numeros'
import type { ItemTreino, Serie, TipoSerie, Treino } from '../base/tipos'
import { Escolha } from '../ui/Escolha'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, ir, useAgora, useVivos, Vazio } from '../ui/ui'
import { anterior, recordes, segundos, totalSeries, ultimaVez, volume } from './calculo'
import type { Exercicio } from './biblioteca'
import { Execucao, Miniatura } from './Execucao'
import { Escolher, useBiblioteca } from './Exercicios'
import { AcertarTreino, GuardarPlano } from './Treinos'
import './treino.css'

const TIPOS: [TipoSerie, string][] = [['Normal', ''], ['Aquecimento', 'A'], ['Drop set', 'D'], ['Falha', 'F']]
// Hora a que acaba o descanso. Fica guardada para sobreviver a fechar a app.
const DESCANSO = 'vida.descanso'

let som: AudioContext | undefined
function apito() {
  if (!som || som.state !== 'running') return
  const o = som.createOscillator()
  const g = som.createGain()
  o.frequency.value = 880
  g.gain.setValueAtTime(0.25, som.currentTime)
  g.gain.exponentialRampToValueAtTime(0.001, som.currentTime + 0.6)
  o.connect(g).connect(som.destination)
  o.start()
  o.stop(som.currentTime + 0.6)
}

function Descanso({ ate, mudar }: { ate: number; mudar: (ate: number) => void }) {
  const agora = useAgora(true, 250)
  const falta = (ate - agora) / 1000
  const acabou = falta <= 0
  useEffect(() => {
    if (!acabou) return
    apito()
    const t = setTimeout(() => mudar(0), 4000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acabou])
  return (
    <div className="descanso" role="timer">
      <strong>{acabou ? 'Próxima série' : duracao(Math.ceil(falta))}</strong>
      {!acabou && <><button className="bt mini" onClick={() => mudar(ate - 15_000)}>−15 s</button><button className="bt mini" onClick={() => mudar(ate + 15_000)}>+15 s</button></>}
      <button className="bt mini" onClick={() => mudar(0)}>Saltar</button>
    </div>
  )
}

/** Número que se grava ao sair do campo. */
function Numero({ valor, rotulo, gravar }: { valor: number; rotulo: string; gravar: (n: number) => void }) {
  return <input key={valor} inputMode="decimal" aria-label={rotulo} defaultValue={valor ? String(valor).replace('.', ',') : ''} placeholder="0" onFocus={(e) => e.target.select()}
    onBlur={(e) => { const n = Math.max(0, lerNumero(e.target.value) ?? 0); if (n !== valor) gravar(n) }} />
}

function Fim({ treino, treinos }: { treino: Treino; treinos: Treino[] }) {
  const bib = useBiblioteca()
  const rec = recordes(treinos, treino)
  const [plano, setPlano] = useState(false)
  return (
    <>
      <Cabeca titulo="Treino terminado" sub={treino.nome} />
      <div className="grelha g3">
        <Cartao titulo="Duração"><p className="valor">{duracao(segundos(treino, 0))}</p></Cartao>
        <Cartao titulo="Volume"><p className="valor">{num(volume(treino), 0)} <small>kg</small></p></Cartao>
        <Cartao titulo="Séries"><p className="valor">{totalSeries(treino)}</p></Cartao>
      </div>
      <div style={{ margin: '14px 0' }}><Cartao titulo="Recordes">{rec.length ? <ul className="lista">{rec.map((r) => <li key={r.exercicioId}><span className="cresce">{bib.get(r.exercicioId)?.nome}</span><strong className="numero">{num(r.kg)} kg</strong></li>)}</ul> : <p className="nota">Sem recordes de carga desta vez. O treino conta na mesma.</p>}</Cartao></div>
      <div className="linha"><button className="bt ouro" onClick={() => ir('saude')}>Ver painel de saúde</button>
        {!treino.planoId && <button className="bt" onClick={() => setPlano(true)}>Guardar como plano</button>}</div>
      {plano && <GuardarPlano treino={treino} fechar={() => setPlano(false)} />}
    </>
  )
}

export function TreinoAtivo() {
  const treinos = useVivos('treinos')
  const bib = useBiblioteca()
  const treino = treinos.find((t) => !t.fim)
  const agora = useAgora(!!treino)
  const [ate, setAte] = useState(() => Number(localStorage.getItem(DESCANSO)) || 0)
  const [escolher, setEscolher] = useState(false)
  const [terminar, setTerminar] = useState(false)
  const [acertar, setAcertar] = useState(false)
  const [opcoes, setOpcoes] = useState<number | null>(null)
  const [ver, setVer] = useState<Exercicio | null>(null)
  const [acabado, setAcabado] = useState<string | null>(null)

  const mudarDescanso = (t: number) => { setAte(t); localStorage.setItem(DESCANSO, String(t)) }
  const fim = treinos.find((t) => t.id === acabado)
  if (fim) return <Fim treino={fim} treinos={treinos} />
  if (!treino) return <><Cabeca titulo="Treino" /><Cartao><Vazio desenho="montanha" texto="Não há nenhum treino a decorrer."><a className="bt ouro" href="#/saude/treinos">Escolher um plano</a></Vazio></Cartao></>

  const id = treino.id
  const mudarItens = (f: (itens: ItemTreino[]) => ItemTreino[]) => alterar('treinos', id, (t) => ({ itens: f(t.itens) }))
  const mudarItem = (k: number, f: (i: ItemTreino) => ItemTreino) => mudarItens((is) => is.map((x, i) => (i === k ? f(x) : x)))
  const mudarSerie = (k: number, s: number, m: Partial<Serie>) => mudarItem(k, (i) => ({ ...i, series: i.series.map((x, j) => (j === s ? { ...x, ...m } : x)) }))
  function marcar(k: number, s: number, feita: boolean, descanso: number) {
    // O som só pode ser preparado num toque do utilizador.
    som ??= new AudioContext()
    som.resume()
    mudarSerie(k, s, { feita })
    if (feita && descanso > 0) mudarDescanso(Date.now() + descanso * 1000)
  }
  async function acabar(m: Pick<Treino, 'nome' | 'inicio' | 'fim'>) {
    // Só ficam as séries feitas.
    await alterar('treinos', id, (t) => ({
      ...m,
      itens: t.itens.map((i) => ({ ...i, series: i.series.filter((s) => s.feita) })).filter((i) => i.series.length),
    }))
    mudarDescanso(0)
    setTerminar(false)
    setAcabado(id)
  }
  const aMudar = opcoes === null ? undefined : treino.itens[opcoes]
  const feitas = treino.itens.reduce((n, i) => n + i.series.filter((s) => s.feita).length, 0)
  const todas = treino.itens.reduce((n, i) => n + i.series.length, 0)
  return (
    <div className="treino">
      <div className="topo-treino">
        <button className="acertar" title="Mudar nome ou hora de início" onClick={() => setAcertar(true)}><h1 className="corta">{treino.nome}</h1><span className="nota numero">{duracao(segundos(treino, agora))} · {feitas} de {todas} séries · {num(volume(treino), 0)} kg</span></button>
        <button className="bt ouro" onClick={() => setTerminar(true)}>Terminar</button>
      </div>
      {treino.itens.map((item, k) => {
        const antes = ultimaVez(treinos, item.exercicioId)
        const e = bib.get(item.exercicioId)
        return (
          <section key={`${item.exercicioId}${k}`} className="exercicio">
            <header><button className="linha cresce" aria-label={`Como fazer ${e?.nome ?? ''}`} onClick={() => setVer(e ?? null)}><Miniatura exercicio={e} /><span><h2>{e?.nome ?? 'Exercício apagado'}</h2><span className="nota">{item.descanso ? `Descanso ${duracao(item.descanso)}` : 'Sem descanso'}</span></span></button>
              <button className="opcoes" aria-label={`Opções de ${e?.nome ?? 'exercício apagado'}`} onClick={() => setOpcoes(k)}><Icone nome="pontos" /></button></header>
            <div className="series">
              <span>Série</span><span>Anterior</span><span>kg</span><span>Reps</span><span />
              {item.series.map((s, j) => {
                const a = anterior(antes, item.series, j)
                return <div key={j} className={`serie ${s.feita ? 'feita' : ''}`}>
                  <Escolha className="" rotulo={`Tipo da série ${j + 1}`} valor={s.tipo} mudar={(t) => mudarSerie(k, j, { tipo: t as TipoSerie })} opcoes={TIPOS.map(([t]) => t)} curto={TIPOS.find(([t]) => t === s.tipo)![1] || j + 1} />
                  <span className="nota numero">{a ? `${num(a.kg)} × ${a.reps}` : '—'}</span>
                  <Numero valor={s.kg} rotulo={`Carga da série ${j + 1}`} gravar={(kg) => mudarSerie(k, j, { kg })} />
                  <Numero valor={s.reps} rotulo={`Repetições da série ${j + 1}`} gravar={(reps) => mudarSerie(k, j, { reps: Math.round(reps) })} />
                  <button className="feita-bt" role="checkbox" aria-checked={s.feita} aria-label={`Série ${j + 1} feita`} onClick={() => marcar(k, j, !s.feita, item.descanso)}><Icone nome="visto" tamanho={18} /></button>
                </div>
              })}
            </div>
            <button className="mais-serie" onClick={() => mudarItem(k, (i) => ({ ...i, series: [...i.series, { tipo: 'Normal', kg: i.series.at(-1)?.kg ?? 0, reps: i.series.at(-1)?.reps ?? 10, feita: false }] }))}><Icone nome="mais" tamanho={16} />Série</button>
          </section>
        )
      })}
      <button className="bt largo" style={{ marginTop: 16 }} onClick={() => setEscolher(true)}><Icone nome="mais" />Juntar exercício</button>
      {ate > 0 && <Descanso key={ate} ate={ate} mudar={mudarDescanso} />}
      {escolher && <Folha titulo="Juntar exercício" fechar={() => setEscolher(false)}><Escolher escolher={(e) => {
        const antes = ultimaVez(treinos, e.id)
        mudarItens((is) => [...is, { exercicioId: e.id, descanso: 90, series: antes.length ? antes.map((s) => ({ ...s, feita: false })) : Array.from({ length: 3 }, () => ({ tipo: 'Normal' as const, kg: 0, reps: 10, feita: false })) }])
        setEscolher(false)
      }} /></Folha>}
      {opcoes !== null && aMudar && <Folha titulo={bib.get(aMudar.exercicioId)?.nome ?? 'Exercício apagado'} fechar={() => setOpcoes(null)}>
        <div className="pilha">
          <label className="campo"><span>Descanso entre séries</span><Escolha className="campo-escolha" rotulo="Descanso entre séries" valor={String(aMudar.descanso)} mudar={(d) => mudarItem(opcoes, (i) => ({ ...i, descanso: Number(d) }))}
            opcoes={[...new Set([0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, aMudar.descanso])].sort((a, b) => a - b).map((n) => [String(n), n ? duracao(n) : 'Sem descanso'] as const)} /></label>
          {aMudar.series.length > 1 && <button className="bt" onClick={() => { mudarItem(opcoes, (i) => ({ ...i, series: i.series.slice(0, -1) })); setOpcoes(null) }}>Tirar a última série</button>}
          <button className="bt perigo" onClick={() => { mudarItens((is) => is.filter((_, i) => i !== opcoes)); setOpcoes(null) }}>Tirar exercício</button>
        </div>
      </Folha>}
      {ver && <Folha titulo={ver.nome} fechar={() => setVer(null)}><Execucao exercicio={ver} /></Folha>}
      {acertar && <Folha titulo="Mudar treino" fechar={() => setAcertar(false)}><AcertarTreino treino={treino} comDuracao={false} botao="Guardar" gravar={({ nome, inicio }) => alterar('treinos', id, { nome, inicio })} /></Folha>}
      {terminar && <Folha titulo="Terminar treino?" fechar={() => setTerminar(false)}>
        <div className="pilha">
          <p className="nota">{feitas ? `${feitas === 1 ? '1 série feita' : `${feitas} séries feitas`}.${feitas < todas ? ' As que estão por fazer não ficam registadas.' : ''}` : 'Ainda não marcaste nenhuma série.'}</p>
          {feitas > 0 && <AcertarTreino treino={treino} comDuracao botao="Terminar e guardar" gravar={acabar} />}
          <button className="bt perigo" onClick={async () => { mudarDescanso(0); await apagar('treinos', id); ir('saude/treinos') }}>Descartar treino</button>
        </div>
      </Folha>}
    </div>
  )
}
