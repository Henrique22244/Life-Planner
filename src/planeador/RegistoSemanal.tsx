import { useState } from 'react'
import { dataCurta, diasDaSemana, hoje, segunda, somarDias } from '../base/datas'
import { criar } from '../base/db'
import { useMetas, type Metas } from '../base/metas'
import { num } from '../base/numeros'
import type { Semana } from '../base/tipos'
import { diaTreino, terminados } from '../saude/calculo'
import { Grafico } from '../ui/graficos'
import { Barra, Cabeca, Cartao, Folha, Formulario, useVivos } from '../ui/ui'

const VAZIA = { ecra: null, foco: null, catering: null, explicacoes: null, casamento: false, notas: '' }
export const metaFoco = (s: Pick<Semana, 'casamento'> | undefined, m: Metas) => (s?.casamento ? m.focoCasamento : m.foco)

/** Treinos de ginásio e de cardio por dia, contados a partir dos registos. */
export function useTreinosPorDia() {
  const treinos = terminados(useVivos('treinos'))
  const cardio = useVivos('cardio')
  return (dias: string[]) => {
    const s = new Set(dias)
    return { ginasio: treinos.filter((t) => s.has(diaTreino(t))).length, cardio: cardio.filter((c) => s.has(c.data)).length }
  }
}

export function RegistoSemanal() {
  const metas = useMetas()
  const contar = useTreinosPorDia()
  const semanas = new Map(useVivos('semanas').map((s) => [s.inicio, s]))
  const [editar, setEditar] = useState<string | null>(null)
  const atual = segunda(hoje())
  // Desde a semana mais antiga registada (no mínimo 8), até à atual.
  const primeira = [...semanas.keys()].filter((k) => k < atual).sort()[0] ?? atual
  const lista: string[] = []
  for (let d = atual; d >= primeira || lista.length < 8; d = somarDias(d, -7)) lista.push(d)
  const s = semanas.get(atual)
  const t = contar(diasDaSemana(atual))
  const cronologica = [...lista].reverse().slice(-16)
  return (
    <>
      <Cabeca titulo="Registo semanal" sub="Ao domingo, 5 minutos. Os treinos contam-se sozinhos."><button className="bt ouro" onClick={() => setEditar(atual)}>Preencher esta semana</button></Cabeca>
      <div className="grelha g3">
        <Cartao titulo="Foco"><p className="valor">{num(s?.foco ?? 0)} <small>de {metaFoco(s, metas)} h</small></p><div style={{ marginTop: 12 }}><Barra valor={(s?.foco ?? 0) / metaFoco(s, metas)} /></div></Cartao>
        <Cartao titulo="Treinos" area="saude"><p className="valor">{t.ginasio + t.cardio} <small>de {metas.treinosAlvo}, mínimo {metas.treinosMin}</small></p><div style={{ marginTop: 12 }}><Barra valor={(t.ginasio + t.cardio) / metas.treinosAlvo} /></div></Cartao>
        <Cartao titulo="Telemóvel por dia"><p className="valor">{num(s?.ecra)} <small>h, meta até {metas.ecra} h</small></p></Cartao>
      </div>
      <div className="grelha g2" style={{ marginTop: 16 }}>
        <Cartao titulo="Horas de foco por semana">
          <Grafico tipo="colunas" rotulos={cronologica.map(dataCurta)} formato={(v) => `${num(v)} h`} alvo={{ nome: 'Meta', valor: metas.foco }}
            series={[{ nome: 'Foco', cor: 'var(--planeador)', valores: cronologica.map((d) => semanas.get(d)?.foco ?? null) }]} />
        </Cartao>
        <Cartao titulo="Semanas"><div className="rolar"><table className="tabela">
          <thead><tr><th>Semana</th><th className="d">Foco</th><th className="d">Treinos</th><th className="d">Ecrã</th><th className="d">Catering</th><th className="d">Explic.</th></tr></thead>
          <tbody>{lista.map((d) => {
            const x = semanas.get(d)
            const n = contar(diasDaSemana(d))
            const cumpriu = (x?.foco ?? 0) >= metaFoco(x, metas)
            return <tr key={d} onClick={() => setEditar(d)} style={{ cursor: 'pointer' }}>
              <td><button>{dataCurta(d)}{x?.casamento && ' · casamento'}</button></td>
              <td className={`d ${x?.foco != null ? (cumpriu ? 'bom' : '') : ''}`}>{x?.foco != null && cumpriu && '✓ '}{num(x?.foco)}</td>
              <td className="d">{n.ginasio + n.cardio}</td><td className="d">{num(x?.ecra)}</td><td className="d">{num(x?.catering)}</td><td className="d">{num(x?.explicacoes)}</td>
            </tr>
          })}</tbody>
        </table></div></Cartao>
      </div>
      {editar && <Folha titulo={`Semana de ${dataCurta(editar)}`} fechar={() => setEditar(null)}>
        <Formulario inicial={{ ...VAZIA, ...semanas.get(editar) }} campos={[
          { n: 'foco', r: 'Foco (h)', t: 'numero', meio: true }, { n: 'ecra', r: 'Telemóvel por dia (h)', t: 'numero', meio: true },
          { n: 'catering', r: 'Catering (h)', t: 'numero', meio: true }, { n: 'explicacoes', r: 'Explicações (h)', t: 'numero', meio: true },
          { n: 'casamento', r: `Casamento ao sábado (meta de ${metas.focoCasamento} h)`, t: 'sim' }, { n: 'notas', r: 'Notas', t: 'area' },
        ]} gravar={(v) => criar('semanas', { ...v, inicio: editar } as unknown as Semana, editar)} />
      </Folha>}
    </>
  )
}
