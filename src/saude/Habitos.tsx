import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { diasDaSemana, diasDoMes, hoje, nomeMes } from '../base/datas'
import { alterar, apagar, criar, db, guardarDiario } from '../base/db'
import { useMetas } from '../base/metas'
import type { Habito } from '../base/tipos'
import { useDiarioEntre } from '../base/useDiario'
import { Icone } from '../ui/icones'
import { Folha, Formulario, useVivos, Vazio, Visto } from '../ui/ui'
import { diaTreino, terminados } from './calculo'
import { semFalhar, sequencia } from './sequencias'
import './habitos.css'

export const chaveDe = (h: Habito) => `habito:${h.id}`
const um = (n: number, unidade: 'dias' | 'semanas') => `${n} ${n === 1 ? unidade.slice(0, -1) : unidade}`

/** Todos os dias marcados de cada hábito, desde sempre. */
export function useMarcas(): Map<string, string[]> {
  return useLiveQuery(async () => {
    const m = new Map<string, string[]>()
    for (const d of await db.diario.where('chave').startsWith('habito:').toArray()) {
      if (!d.deletedAt && d.numero === 1) m.set(d.chave, [...(m.get(d.chave) ?? []), d.data])
    }
    return m
  }, []) ?? new Map()
}

export function ListaHabitos({ data }: { data: string }) {
  const habitos = [...useVivos('habitos')].sort((a, b) => a.ordem - b.ordem)
  const semana = diasDaSemana(data)
  const marcas = useMarcas()
  const [editar, setEditar] = useState<Partial<Habito> | null>(null)
  return (
    <>
      {habitos.length ? <ul className="lista">{habitos.map((h) => {
        const meus = marcas.get(chaveDe(h)) ?? []
        const marcado = meus.includes(data)
        const marcar = () => guardarDiario(data, chaveDe(h), { numero: marcado ? 0 : 1 })
        if (h.evitar) {
          const s = semFalhar(meus, h.desde ?? data, data)
          return <li key={h.id}><button className="toque" onClick={() => setEditar(h)}><strong>{h.nome}</strong><span>{um(s.atual, 'dias')} sem falhar · recorde {s.recorde}</span></button>
            <button className={`bt mini ${marcado ? 'perigo' : ''}`} aria-pressed={marcado} aria-label={`Falhei: ${h.nome}`} onClick={marcar}>{marcado ? 'Falhei' : 'Falhei?'}</button></li>
        }
        const s = sequencia(meus, h.metaSemana, data)
        return <li key={h.id}><Visto feito={marcado} rotulo={h.nome} mudar={marcar} />
          <button className="toque" onClick={() => setEditar(h)}><strong>{h.nome}</strong><span>{meus.filter((d) => semana.includes(d)).length} de {h.metaSemana} esta semana · {um(s.atual, s.unidade)} seguid{s.unidade === 'dias' ? 'os' : 'as'} · recorde {s.recorde}</span></button></li>
      })}</ul> : <Vazio texto="Ainda sem hábitos." />}
      <button className="bt mini" style={{ marginTop: 12 }} onClick={() => setEditar({})}><Icone nome="mais" tamanho={16} />Hábito</button>
      {editar && <Folha titulo={editar.id ? 'Editar hábito' : 'Novo hábito'} fechar={() => setEditar(null)}>
        <Formulario inicial={{ nome: '', metaSemana: 7, evitar: false, ...editar }} campos={[{ n: 'nome', r: 'Hábito', obrig: true }, { n: 'metaSemana', r: 'Vezes por semana', t: 'numero', obrig: true }, { n: 'evitar', r: 'É um hábito a evitar', t: 'sim' }]}
          gravar={(v) => {
            const evitar = v.evitar as boolean
            const dados = { nome: v.nome as string, metaSemana: Math.min(7, Math.max(1, Math.round(v.metaSemana as number))), evitar, desde: editar.desde || hoje() }
            return editar.id ? alterar('habitos', editar.id, dados) : criar('habitos', { ...dados, ordem: (habitos.at(-1)?.ordem ?? 0) + 1 })
          }} apagar={editar.id ? () => apagar('habitos', editar.id!) : undefined} />
      </Folha>}
    </>
  )
}

/** Grelha de consistência: cada quadrado aceso é um dia cumprido. */
export function QuadradosMes({ mes }: { mes: string }) {
  const metas = useMetas()
  const dias = diasDoMes(mes)
  const diario = useDiarioEntre(dias[0]!, dias.at(-1)!)
  const habitos = [...useVivos('habitos')].sort((a, b) => a.ordem - b.ordem)
  const comTreino = new Set([...terminados(useVivos('treinos')).map(diaTreino), ...useVivos('cardio').map((c) => c.data)])
  const passados = dias.filter((d) => d <= hoje()).length
  const valor = new Map(diario.map((d) => [`${d.data}|${d.chave}`, d.numero]))
  const linhas: { nome: string; feito: (d: string) => boolean; semana: number; chave?: string; evitar?: boolean }[] = [
    { nome: 'Treino', feito: (d) => comTreino.has(d), semana: metas.treinosAlvo },
    { nome: `Sono de ${metas.sono} h`, feito: (d) => (valor.get(`${d}|sono`) ?? 0) >= metas.sono, semana: 7 },
    { nome: 'Água', feito: (d) => (valor.get(`${d}|agua`) ?? 0) >= metas.copos, semana: 7 },
    ...habitos.map((h) => ({
      nome: h.nome, semana: h.evitar ? 7 : h.metaSemana, chave: chaveDe(h), evitar: h.evitar,
      feito: (d: string) => (h.evitar ? d >= (h.desde ?? d) && d <= hoje() && valor.get(`${d}|${chaveDe(h)}`) !== 1 : valor.get(`${d}|${chaveDe(h)}`) === 1),
    })),
  ]
  return (
    <div className="quadrados" aria-label={`Consistência em ${nomeMes(mes)}`}>
      {linhas.map((l) => {
        const n = dias.filter(l.feito).length
        const esperado = (passados * l.semana) / 7
        return (
          <div key={l.chave ?? l.nome}>
            <div className="linha entre"><span className="corta">{l.nome}</span><span className="nota numero">{n} {n === 1 ? 'dia' : 'dias'}{passados > 0 && ` · ${Math.min(100, Math.round((n / esperado) * 100))} %`}</span></div>
            <div className="fila" style={{ gridTemplateColumns: `repeat(${dias.length}, 1fr)` }}>{dias.map((d) => {
              const f = l.feito(d)
              const props = { className: `q ${f ? 'sim' : ''} ${d === hoje() ? 'hoje' : ''} ${d > hoje() ? 'futuro' : ''}`, title: `${Number(d.slice(8))}: ${f ? 'cumprido' : 'por cumprir'}` }
              return l.chave && d <= hoje()
                ? <button key={d} {...props} aria-label={`${l.nome}, dia ${Number(d.slice(8))}`} aria-pressed={f} onClick={() => guardarDiario(d, l.chave!, { numero: (l.evitar ? valor.get(`${d}|${l.chave}`) !== 1 : !f) ? 1 : 0 })} />
                : <i key={d} {...props} />
            })}</div>
          </div>
        )
      })}
      <div className="legenda"><span><i style={{ background: 'var(--ouro)' }} />Dia cumprido</span><span><i style={{ background: 'var(--trilho)' }} />Por cumprir</span></div>
    </div>
  )
}
