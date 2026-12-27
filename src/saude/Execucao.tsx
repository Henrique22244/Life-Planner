import { Icone } from '../ui/icones'
import type { Exercicio } from './biblioteca'
import { MusculosTrabalhados } from './Corpo'
import dados from './execucao.json'
import './execucao.css'

const EXECUCAO: Record<string, { img: number; passos: string[] } | undefined> = dados
const imagem = (id: string, n: number) => `${import.meta.env.BASE_URL}exercicios/${id}-${n}.webp`

export function Miniatura({ id }: { id: string }) {
  return EXECUCAO[id]?.img
    ? <img className="miniatura" src={imagem(id, 0)} alt="" width="66" height="44" loading="lazy" />
    : <span className="miniatura" aria-hidden="true"><Icone nome="haltere" tamanho={20} /></span>
}

/** Posição inicial e final, passos e músculos trabalhados. */
export function Execucao({ exercicio: e }: { exercicio: Exercicio }) {
  const x = EXECUCAO[e.id]
  return (
    <div className="pilha">
      {x?.img ? <div className="execucao-imagens">
        <img src={imagem(e.id, 0)} alt={`${e.nome}, posição inicial`} width="360" height="240" />
        <img src={imagem(e.id, 1)} alt={`${e.nome}, posição final`} width="360" height="240" />
      </div> : null}
      {x && <ol className="execucao-passos">{x.passos.map((p) => <li key={p}>{p}</li>)}</ol>}
      <p><strong>{e.musculo}</strong>{e.secundarios.length > 0 && <span className="nota"> · {e.secundarios.join(', ')}</span>}<br /><span className="nota">{e.equipamento}</span></p>
      <MusculosTrabalhados principal={e.musculo} secundarios={e.secundarios} />
    </div>
  )
}
