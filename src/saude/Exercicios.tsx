import { useMemo, useState } from 'react'
import { dataCurta } from '../base/datas'
import { apagar, criar } from '../base/db'
import { num } from '../base/numeros'
import type { ExercicioProprio } from '../base/tipos'
import { Grafico } from '../ui/graficos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { cargaMaxima, diaTreino, terminados } from './calculo'
import { biblioteca, EQUIPAMENTOS, MUSCULOS, procurar, type Exercicio } from './biblioteca'

export function useBiblioteca() {
  const proprios = useVivos('exercicios')
  return useMemo(() => biblioteca(proprios), [proprios])
}

function NovoExercicio({ nome, fechar, criado }: { nome: string; fechar: () => void; criado?: (e: Exercicio) => void }) {
  return (
    <Folha titulo="Novo exercício" fechar={fechar}>
      <Formulario inicial={{ nome, musculo: MUSCULOS[0], equipamento: EQUIPAMENTOS[0] }} campos={[
        { n: 'nome', r: 'Nome', obrig: true }, { n: 'musculo', r: 'Músculo principal', t: 'escolha', op: MUSCULOS, meio: true }, { n: 'equipamento', r: 'Equipamento', t: 'escolha', op: EQUIPAMENTOS, meio: true },
      ]} gravar={async (v) => { const e = { ...v, secundarios: [] } as unknown as ExercicioProprio; criado?.({ ...e, id: await criar('exercicios', e) }) }} />
    </Folha>
  )
}

/** Pesquisa na biblioteca; serve a página e a escolha dentro de um treino. */
export function Escolher({ escolher }: { escolher: (e: Exercicio) => void }) {
  const bib = useBiblioteca()
  const [texto, setTexto] = useState('')
  const [musculo, setMusculo] = useState('')
  const [novo, setNovo] = useState(false)
  const achados = procurar(bib.values(), texto, musculo)
  return (
    <div className="pilha">
      <div className="linha"><input className="entrada" type="search" placeholder="Procurar exercício" aria-label="Procurar exercício" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <select className="simples" aria-label="Músculo" value={musculo} onChange={(e) => setMusculo(e.target.value)}><option value="">Todos</option>{MUSCULOS.map((m) => <option key={m}>{m}</option>)}</select></div>
      {achados.length ? <ul className="lista">{achados.map((e) => (
        <li key={e.id}><button className="toque" onClick={() => escolher(e)}><strong>{e.nome}</strong><span>{e.musculo} · {e.equipamento}</span></button></li>
      ))}</ul> : <Vazio texto="Nenhum exercício com esse nome." />}
      <button className="bt" onClick={() => setNovo(true)}><Icone nome="mais" />Criar exercício</button>
      {novo && <NovoExercicio nome={achados.length ? '' : texto} fechar={() => setNovo(false)} criado={escolher} />}
    </div>
  )
}

export function Exercicios() {
  const [aberto, setAberto] = useState<Exercicio | null>(null)
  const treinos = terminados(useVivos('treinos'))
  const proprios = new Set(useVivos('exercicios').map((e) => e.id))
  const historia = aberto ? [...treinos].reverse().map((t) => ({ dia: diaTreino(t), kg: cargaMaxima(t, aberto.id) })).filter((x) => x.kg > 0) : []
  return (
    <>
      <Cabeca titulo="Exercícios" sub="Toca num exercício para veres a evolução da carga." />
      <Cartao><Escolher escolher={setAberto} /></Cartao>
      {aberto && <Folha titulo={aberto.nome} fechar={() => setAberto(null)}>
        <p className="nota" style={{ marginBottom: 14 }}>{[aberto.musculo, ...aberto.secundarios].join(', ')} · {aberto.equipamento}</p>
        {historia.length ? <Grafico tipo="linha" rotulos={historia.map((h) => dataCurta(h.dia))} formato={(v) => `${num(v)} kg`} series={[{ nome: 'Carga máxima', cor: 'var(--saude)', valores: historia.map((h) => h.kg) }]} /> : <Vazio texto="Ainda não fizeste este exercício com carga." />}
        {proprios.has(aberto.id) && <button className="bt perigo" style={{ marginTop: 14 }} onClick={() => { apagar('exercicios', aberto.id); setAberto(null) }}>Apagar exercício</button>}
      </Folha>}
    </>
  )
}
