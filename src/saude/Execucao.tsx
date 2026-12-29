import { Icone } from '../ui/icones'
import type { Exercicio } from './biblioteca'
import { MapaMini, MusculosTrabalhados } from './Corpo'
import dados from './execucao.json'
import './execucao.css'

const EXECUCAO: Record<string, { img: number; passos: string[] } | undefined> = dados
const imagem = (id: string, n: number) => `${import.meta.env.BASE_URL}exercicios/${id}-${n}.webp`

/** Boneco do exercício; sem boneco, o corpo com o músculo principal pintado. */
export const Miniatura = ({ exercicio: e }: { exercicio?: Exercicio }) => (
  <span className="miniatura" aria-hidden="true">{!e ? <Icone nome="haltere" />
    : EXECUCAO[e.id]?.img ? <img src={imagem(e.id, 0)} alt="" width="48" height="48" loading="lazy" />
    : <MapaMini principal={e.musculo} secundarios={e.secundarios} />}</span>
)

/** O movimento, os passos e os músculos trabalhados. */
export function Execucao({ exercicio: e }: { exercicio: Exercicio }) {
  const x = EXECUCAO[e.id]
  return (
    <div className="pilha">
      {x?.img ? <div className="figura">
        <img src={imagem(e.id, 0)} alt={`${e.nome}, posição inicial`} width="288" height="288" />
        <img src={imagem(e.id, 1)} alt={`${e.nome}, posição final`} width="288" height="288" />
      </div> : <MusculosTrabalhados principal={e.musculo} secundarios={e.secundarios} />}
      <p><strong>{e.musculo}</strong>{e.secundarios.length > 0 && <span className="nota"> · {e.secundarios.join(', ')}</span>}<br /><span className="nota">{e.equipamento}</span></p>
      {x && <ol className="execucao-passos">{x.passos.map((p) => <li key={p}>{p}</li>)}</ol>}
    </div>
  )
}
