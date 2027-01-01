import { useMemo, useState } from 'react'
import { dataCurta } from '../base/datas'
import { apagar, criar } from '../base/db'
import { num } from '../base/numeros'
import type { ExercicioProprio } from '../base/tipos'
import { Escolha } from '../ui/Escolha'
import { Grafico } from '../ui/graficos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { cargaMaxima, diaTreino, terminados } from './calculo'
import { MapaMini } from './Corpo'
import { Execucao, Miniatura } from './Execucao'
import { biblioteca, EQUIPAMENTOS, MUSCULOS, procurar, type Exercicio } from './biblioteca'

export function useBiblioteca() {
  const proprios = useVivos('exercicios')
  return useMemo(() => biblioteca(proprios), [proprios])
}

const desenhoMusculo = (m: string) => m && <MapaMini principal={m} secundarios={[]} />

function NovoExercicio({ nome, fechar, criado }: { nome: string; fechar: () => void; criado?: (e: Exercicio) => void }) {
  return (
    <Folha titulo="Novo exercício" fechar={fechar}>
      <Formulario inicial={{ nome, musculo: MUSCULOS[0], equipamento: EQUIPAMENTOS[0] }} campos={[
        { n: 'nome', r: 'Nome', obrig: true }, { n: 'musculo', r: 'Músculo principal', t: 'escolha', op: MUSCULOS, desenho: desenhoMusculo, meio: true }, { n: 'equipamento', r: 'Equipamento', t: 'escolha', op: EQUIPAMENTOS, meio: true },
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
      <div className="linha"><input className="entrada" type="search" placeholder="Procurar" aria-label="Procurar exercício" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Escolha rotulo="Músculo" valor={musculo} mudar={setMusculo} opcoes={[['', 'Todos'], ...MUSCULOS]} desenho={desenhoMusculo} /></div>
      {achados.length ? <ul className="lista">{achados.map((e) => (
        <li key={e.id}><button type="button" className="toque com-imagem" onClick={() => escolher(e)}><Miniatura exercicio={e} /><span><strong>{e.nome}</strong><span>{e.musculo} · {e.equipamento}</span></span></button></li>
      ))}</ul> : <Vazio texto="Nenhum exercício com esse nome." />}
      <button className="bt" onClick={() => setNovo(true)}><Icone nome="mais" />Criar exercício</button>
      {novo && <NovoExercicio nome={achados.length ? '' : texto} fechar={() => setNovo(false)} criado={escolher} />}
    </div>
  )
}

export function Exercicios() {
  const [aberto, setAberto] = useState<Exercicio | null>(null)
  const [confirma, setConfirma] = useState(false)
  const treinos = terminados(useVivos('treinos'))
  const proprios = new Set(useVivos('exercicios').map((e) => e.id))
  const historia = aberto ? [...treinos].reverse().map((t) => ({ dia: diaTreino(t), kg: cargaMaxima(t, aberto.id) })).filter((x) => x.kg > 0) : []
  return (
    <>
      <Cabeca titulo="Exercícios" />
      <Cartao><Escolher escolher={setAberto} /></Cartao>
      <p className="nota" style={{ marginTop: 12 }}>Imagens: <a href="https://github.com/everkinetic/data">Everkinetic</a>, coloridas por <a href="https://github.com/ABaiMate/open-exercise-muscles">open-exercise-muscles</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
      {aberto && <Folha titulo={aberto.nome} fechar={() => { setAberto(null); setConfirma(false) }}>
        <Execucao exercicio={aberto} />
        <h2 style={{ margin: '18px 0 8px' }}>Carga máxima</h2>
        {historia.length ? <Grafico tipo="linha" rotulos={historia.map((h) => dataCurta(h.dia))} formato={(v) => `${num(v)} kg`} series={[{ nome: 'Carga máxima', cor: 'var(--saude)', valores: historia.map((h) => h.kg) }]} /> : <Vazio desenho="montanha" texto="A evolução aparece depois do primeiro treino com carga." />}
        {proprios.has(aberto.id) && <button className="bt perigo" style={{ marginTop: 16 }} onClick={() => { if (!confirma) return setConfirma(true); apagar('exercicios', aberto.id); setConfirma(false); setAberto(null) }}>{confirma ? 'Confirmar' : 'Apagar exercício'}</button>}
      </Folha>}
    </>
  )
}
