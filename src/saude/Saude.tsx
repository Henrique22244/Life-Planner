import { useMemo, useState } from 'react'
import { dataCurta, diasDaSemana, hoje, nomeMes, segunda, somarDias } from '../base/datas'
import { useMetas } from '../base/metas'
import { num } from '../base/numeros'
import { useDiarioEntre } from '../base/useDiario'
import { useTreinosPorDia } from '../planeador/RegistoSemanal'
import { BarrasH, Grafico } from '../ui/graficos'
import { Barra, Cabeca, Cartao, Segmentos, useVivos } from '../ui/ui'
import { diasAteRecuperar, fadiga, seriesPorMusculo } from './calculo'
import { Cardio, EditarCardio } from './Cardio'
import { Corpo } from './Corpo'
import { Exercicios, useBiblioteca } from './Exercicios'
import { QuadradosMes, ListaHabitos } from './Habitos'
import { MapaAnual } from './MapaAnual'
import { Medidas } from './Medidas'
import { Agua, Sono } from './SonoAgua'
import { TreinoAtivo } from './TreinoAtivo'
import { iniciarTreino, Treinos } from './Treinos'

const SECOES: [string, string][] = [
  ['saude/painel', 'Painel'], ['saude/treinos', 'Treinos'], ['saude/exercicios', 'Exercícios'], ['saude/cardio', 'Cardio'], ['saude/medidas', 'Medidas'],
]

function Painel() {
  const treinos = useVivos('treinos')
  const bib = useBiblioteca()
  const metas = useMetas()
  const contar = useTreinosPorDia()
  const [cardio, setCardio] = useState(false)
  const d = hoje()
  const semanas = Array.from({ length: 10 }, (_, i) => somarDias(segunda(d), -7 * (9 - i)))
  const feitos = semanas.map((s) => contar(diasDaSemana(s)))
  const esta = feitos.at(-1)!
  const n = esta.ginasio + esta.cardio
  const f = useMemo(() => fadiga(treinos, bib, Date.now()), [treinos, bib])
  const faltam = useMemo(() => diasAteRecuperar(treinos, bib, Date.now()), [treinos, bib])
  const musculos = [...seriesPorMusculo(treinos, bib, segunda(d))].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
  const noites = Array.from({ length: 14 }, (_, i) => somarDias(d, i - 13))
  const sono = new Map(useDiarioEntre(noites[0]!, d).filter((x) => x.chave === 'sono').map((x) => [x.data, x.numero]))
  return (
    <>
      <Cabeca titulo="Saúde e treino">
        <button className="bt" onClick={() => setCardio(true)}>Registar cardio</button>
        <button className="bt ouro" onClick={() => iniciarTreino(null, treinos)}>{treinos.some((t) => !t.fim) ? 'Continuar treino' : 'Iniciar treino'}</button>
      </Cabeca>
      <div className="grelha g3">
        <div className="lado">
          <Cartao titulo="Treinos desta semana" icone="haltere">
            <p className="valor">{n} <small>de {metas.treinosAlvo}, mínimo {metas.treinosMin}</small></p>
            <div style={{ margin: '12px 0 8px' }}><Barra valor={n / metas.treinosAlvo} /></div>
            <p className="nota">{esta.ginasio} de ginásio e {esta.cardio} de cardio.</p>
          </Cartao>
          <Sono data={d} />
          <Agua data={d} />
        </div>
        <Cartao titulo="Fadiga muscular" icone="saude"><Corpo fadiga={f} dias={faltam} /></Cartao>
        <div className="lado">
          <Cartao titulo={nomeMes(d.slice(0, 7))}><QuadradosMes mes={d.slice(0, 7)} /></Cartao>
          <Cartao titulo="Hábitos de hoje"><ListaHabitos data={d} /></Cartao>
        </div>
        <Cartao titulo="Séries por músculo, esta semana">{musculos.length ? <BarrasH itens={musculos} formato={(v) => num(v)} /> : <p className="nota">Sem treinos esta semana.</p>}</Cartao>
        <Cartao titulo="Treinos por semana"><Grafico tipo="colunas" rotulos={semanas.map(dataCurta)} formato={(v) => num(v, 0)} alvo={{ nome: 'Mínimo', valor: metas.treinosMin }}
          series={[{ nome: 'Ginásio', cor: 'var(--saude)', valores: feitos.map((x) => x.ginasio) }, { nome: 'Cardio', cor: 'var(--viagens)', valores: feitos.map((x) => x.cardio) }]} /></Cartao>
        <Cartao titulo="Sono, últimas 2 semanas"><Grafico tipo="linha" rotulos={noites.map(dataCurta)} formato={(v) => `${num(v, 2)} h`} alvo={{ nome: 'Meta', valor: metas.sono }} series={[{ nome: 'Sono', cor: 'var(--planeador)', valores: noites.map((x) => sono.get(x) ?? null) }]} /></Cartao>
      </div>
      <div className="grelha" style={{ marginTop: 16 }}><Cartao titulo="O teu ano"><MapaAnual /></Cartao></div>
      {cardio && <EditarCardio cardio={{}} fechar={() => setCardio(false)} />}
    </>
  )
}

export function Saude({ secao = 'painel' }: { secao?: string }) {
  const s = secao || 'painel'
  if (s === 'treino') return <TreinoAtivo />
  return (
    <>
      <Segmentos itens={SECOES} atual={`saude/${s}`} />
      {s === 'painel' && <Painel />}
      {s === 'treinos' && <Treinos />}
      {s === 'exercicios' && <Exercicios />}
      {s === 'cardio' && <Cardio />}
      {s === 'medidas' && <Medidas />}
    </>
  )
}
