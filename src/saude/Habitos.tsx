import { useState } from 'react'
import { diasDaSemana, diasDoMes, hoje, nomeMes } from '../base/datas'
import { alterar, apagar, criar, guardarDiario } from '../base/db'
import { useMetas } from '../base/metas'
import type { Habito } from '../base/tipos'
import { useDiarioEntre } from '../base/useDiario'
import { Icone } from '../ui/icones'
import { Folha, Formulario, useVivos, Vazio, Visto } from '../ui/ui'
import { diaTreino, terminados } from './calculo'
import './habitos.css'

const chaveDe = (h: Habito) => `habito:${h.id}`

export function ListaHabitos({ data }: { data: string }) {
  const habitos = [...useVivos('habitos')].sort((a, b) => a.ordem - b.ordem)
  const semana = diasDaSemana(data)
  const diario = useDiarioEntre(semana[0]!, semana[6]!)
  const [editar, setEditar] = useState<Partial<Habito> | null>(null)
  return (
    <>
      {habitos.length ? <ul className="lista">{habitos.map((h) => {
        const meus = diario.filter((d) => d.chave === chaveDe(h) && d.numero === 1)
        const feito = meus.some((d) => d.data === data)
        return <li key={h.id}><Visto feito={feito} rotulo={h.nome} mudar={() => guardarDiario(data, chaveDe(h), { numero: feito ? 0 : 1 })} />
          <button className="toque" onClick={() => setEditar(h)}><strong>{h.nome}</strong><span>{meus.length} de {h.metaSemana} esta semana</span></button></li>
      })}</ul> : <Vazio texto="Ainda sem hábitos." />}
      <button className="bt mini" style={{ marginTop: 12 }} onClick={() => setEditar({})}><Icone nome="mais" tamanho={16} />Hábito</button>
      {editar && <Folha titulo={editar.id ? 'Editar hábito' : 'Novo hábito'} fechar={() => setEditar(null)}>
        <Formulario inicial={{ nome: '', metaSemana: 7, ...editar }} campos={[{ n: 'nome', r: 'Hábito', obrig: true }, { n: 'metaSemana', r: 'Vezes por semana', t: 'numero', obrig: true }]}
          gravar={(v) => {
            const dados = { nome: v.nome as string, metaSemana: Math.min(7, Math.max(1, Math.round(v.metaSemana as number))) }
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
  const linhas: { nome: string; feito: (d: string) => boolean; semana: number; chave?: string }[] = [
    { nome: 'Treino', feito: (d) => comTreino.has(d), semana: metas.treinosAlvo },
    { nome: `Sono de ${metas.sono} h`, feito: (d) => (valor.get(`${d}|sono`) ?? 0) >= metas.sono, semana: 7 },
    { nome: 'Água', feito: (d) => (valor.get(`${d}|agua`) ?? 0) >= metas.copos, semana: 7 },
    ...habitos.map((h) => ({ nome: h.nome, feito: (d: string) => valor.get(`${d}|${chaveDe(h)}`) === 1, semana: h.metaSemana, chave: chaveDe(h) })),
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
                ? <button key={d} {...props} aria-label={`${l.nome}, dia ${Number(d.slice(8))}`} aria-pressed={f} onClick={() => guardarDiario(d, l.chave!, { numero: f ? 0 : 1 })} />
                : <i key={d} {...props} />
            })}</div>
          </div>
        )
      })}
      <div className="legenda"><span><i style={{ background: 'var(--ouro)' }} />Dia cumprido</span><span><i style={{ background: 'var(--trilho)' }} />Por cumprir</span></div>
    </div>
  )
}
