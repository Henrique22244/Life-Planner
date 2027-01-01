import { useState } from 'react'
import { dataCompleta, faltam } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { eur, num } from '../base/numeros'
import type { Marco, Objetivo } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Anel, Barra, Cabeca, Cartao, Folha, Formulario, useVivos, Vazio, Visto } from '../ui/ui'
import { partidaDe, progresso, valorAtual, type Fontes } from './regras'
import { Sonhos } from './Sonhos'
import { useFontes } from './useFontes'

export const FONTES = [
  ['manual', 'Escrevo eu'], ['patrimonio', 'Património (finanças)'], ['investido', 'Valor investido (finanças)'], ['treinos', 'Treinos de ginásio feitos'],
  ['cardio', 'Sessões de cardio feitas'], ['livros', 'Livros lidos (estante)'], ['peso', 'Peso'], ['cintura', 'Cintura'], ['peito', 'Peito'], ['braco', 'Braço'], ['coxa', 'Coxa'],
] as const
const TRIMESTRES = [['0', 'Ano inteiro'], ['1', 'T1 · jan a mar'], ['2', 'T2 · abr a jun'], ['3', 'T3 · jul a set'], ['4', 'T4 · out a dez']] as const
const NOVO = { titulo: '', area: '', ano: 2027, trimestre: 0, prazo: '', estado: 'Aceite', comoSei: '', fonte: 'manual', partida: 0, alvo: 1, unidade: '', valorManual: 0 }

const mostrar = (v: number | null, unidade: string) => (unidade === '€' ? eur(v, 0) : `${num(v)}${unidade && v !== null ? ` ${unidade}` : ''}`)

export function EditarObjetivo({ objetivo, fechar }: { objetivo: Partial<Objetivo>; fechar: () => void }) {
  const areas = [...new Set(useVivos('objetivos').map((o) => o.area).filter(Boolean))]
  const id = objetivo.id
  return (
    <Folha titulo={id ? 'Editar objetivo' : 'Novo objetivo'} fechar={fechar}>
      <Formulario inicial={{ ...NOVO, ...objetivo }} campos={[
        { n: 'titulo', r: 'Objetivo', obrig: true },
        { n: 'area', r: 'Área', sugestoes: areas, meio: true },
        { n: 'trimestre', r: 'Quando', t: 'escolha', op: TRIMESTRES, meio: true },
        { n: 'prazo', r: 'Até', t: 'data', meio: true },
        { n: 'estado', r: 'Estado', t: 'escolha', op: ['Proposta', 'Aceite', 'Em curso', 'Feito'], meio: true },
        { n: 'comoSei', r: 'Como sei que consegui' },
        { n: 'fonte', r: 'De onde vem o valor', t: 'escolha', op: FONTES },
        { n: 'partida', r: 'Partida (se faltar o fecho)', t: 'numero', obrig: true, meio: true },
        { n: 'alvo', r: 'Alvo', t: 'numero', obrig: true, meio: true },
        { n: 'valorManual', r: 'Valor atual (se escreveres tu)', t: 'numero', obrig: true, meio: true },
        { n: 'unidade', r: 'Unidade', dica: '€, kg, livros…', meio: true },
      ]} gravar={(v) => {
        const dados = { ...v, trimestre: Number(v.trimestre), ano: objetivo.ano ?? 2027 } as unknown as Objetivo
        return id ? alterar('objetivos', id, dados) : criar('objetivos', dados)
      }} apagar={id ? () => apagar('objetivos', id) : undefined} />
    </Folha>
  )
}

export function LinhaObjetivo({ o, fontes, abrir }: { o: Objetivo; fontes: Fontes; abrir?: () => void }) {
  const p = progresso(o, fontes)
  const v = valorAtual(o, fontes)
  const partida = partidaDe(o, fontes)
  // Um objetivo de sim ou não (0 a 1) não precisa de barra nem de números.
  const simples = o.fonte === 'manual' && o.partida === 0 && o.alvo === 1
  return (
    <li>
      {simples && <Visto feito={o.estado === 'Feito'} rotulo={`${o.titulo} feito`} mudar={() => alterar('objetivos', o.id, { estado: o.estado === 'Feito' ? 'Aceite' : 'Feito' })} />}
      <button className="toque" onClick={abrir} disabled={!abrir}>
        <strong className={simples && o.estado === 'Feito' ? 'feito' : ''}>{o.titulo}</strong>
        {!simples && <div style={{ margin: '7px 0 5px' }}><Barra valor={p} /></div>}
        <span>{[!simples && `${mostrar(v, o.unidade)} de ${mostrar(o.alvo, o.unidade)}`, !simples && partida !== 0 && `partida ${mostrar(partida, o.unidade)}`, o.prazo && `até ${dataCompleta(o.prazo)}`].filter(Boolean).join(' · ') || o.comoSei}</span>
      </button>
      {o.estado === 'Proposta' && <span className="etiqueta">Proposta</span>}
      {!simples && <strong className="numero">{Math.round(p * 100)} %</strong>}
    </li>
  )
}

export const areasDe = (os: Objetivo[], fontes: Fontes) => [...new Set(os.map((o) => o.area || 'Geral'))].sort((a, b) => a.localeCompare(b, 'pt')).map((area) => {
  const meus = os.filter((o) => (o.area || 'Geral') === area).sort((a, b) => a.prazo.localeCompare(b.prazo))
  return { area, meus, media: meus.reduce((s, o) => s + progresso(o, fontes), 0) / meus.length }
})

export function Objetivos() {
  const objetivos = useVivos('objetivos')
  const marcos = [...useVivos('marcos')].sort((a, b) => a.data.localeCompare(b.data))
  const fontes = useFontes()
  const [editar, setEditar] = useState<Partial<Objetivo> | null>(null)
  const [marco, setMarco] = useState<Partial<Marco> | null>(null)
  const doAno = objetivos.filter((o) => o.trimestre === 0)
  return (
    <>
      <Cabeca titulo="Objetivos 2027">
        <button className="bt ouro" onClick={() => setEditar({})}><Icone nome="mais" />Objetivo</button>
      </Cabeca>
      <Sonhos />
      {doAno.length === 0 && <Cartao><Vazio desenho="montanha" texto="Escolhe um objetivo para o ano. A app acompanha o progresso por ti." /></Cartao>}
      <div className="grelha g3">{areasDe(doAno, fontes).map(({ area, meus, media }) => (
        <Cartao key={area}>
          <div className="linha" style={{ marginBottom: 12 }}><Anel valor={media} tamanho={58} /><div><h2>{area}</h2><p className="nota">{meus.length} {meus.length === 1 ? 'objetivo' : 'objetivos'}</p></div></div>
          <ul className="lista">{meus.map((o) => <LinhaObjetivo key={o.id} o={o} fontes={fontes} abrir={() => setEditar(o)} />)}</ul>
        </Cartao>
      ))}</div>
      <h2 style={{ margin: '24px 0 12px', fontSize: 'var(--t4)' }}>Por trimestre</h2>
      <div className="grelha g4">{TRIMESTRES.slice(1).map(([n, nome]) => (
        <Cartao key={n} titulo={nome} lado={<button className="bt mini icone" aria-label={`Novo objetivo em ${nome}`} onClick={() => setEditar({ trimestre: Number(n) })}><Icone nome="mais" tamanho={16} /></button>}>
          {objetivos.some((o) => o.trimestre === Number(n))
            ? <ul className="lista">{objetivos.filter((o) => o.trimestre === Number(n)).sort((a, b) => a.prazo.localeCompare(b.prazo)).map((o) => <LinhaObjetivo key={o.id} o={o} fontes={fontes} abrir={() => setEditar(o)} />)}</ul>
            : <Vazio desenho="montanha" texto="Nada para este trimestre." />}
        </Cartao>
      ))}</div>
      <div className="grelha" style={{ marginTop: 16 }}>
        <Cartao titulo="Marcos" lado={<button className="bt mini" onClick={() => setMarco({})}><Icone nome="mais" tamanho={16} />Marco</button>}>
          {marcos.length ? <ul className="lista">{marcos.map((m) => (
            <li key={m.id}><Visto feito={m.feito} rotulo={`${m.titulo} feito`} mudar={() => alterar('marcos', m.id, { feito: !m.feito })} />
              <button className="toque" onClick={() => setMarco(m)}><strong className={m.feito ? 'feito' : ''}>{m.titulo}</strong><span>{[m.area, m.data && dataCompleta(m.data)].filter(Boolean).join(' · ')}</span></button>
              {!m.feito && m.data && <span className="etiqueta">{faltam(m.data)}</span>}</li>
          ))}</ul> : <Vazio desenho="montanha" texto="Marca datas importantes no caminho dos teus objetivos." />}
        </Cartao>
      </div>
      {editar && <EditarObjetivo objetivo={editar} fechar={() => setEditar(null)} />}
      {marco && <Folha titulo={marco.id ? 'Editar marco' : 'Novo marco'} fechar={() => setMarco(null)}>
        <Formulario inicial={{ titulo: '', area: '', data: '', ...marco }} campos={[{ n: 'titulo', r: 'Marco', obrig: true }, { n: 'area', r: 'Área', meio: true }, { n: 'data', r: 'Data', t: 'data', obrig: true, meio: true }]}
          gravar={(v) => (marco.id ? alterar('marcos', marco.id, v as Partial<Marco>) : criar('marcos', { ...v, feito: false } as unknown as Marco))}
          apagar={marco.id ? () => apagar('marcos', marco.id!) : undefined} />
      </Folha>}
    </>
  )
}
