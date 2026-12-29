import { useState } from 'react'
import { diasDoMes, hoje, nomeMes } from '../base/datas'
import { guardarDiario } from '../base/db'
import { useMetas } from '../base/metas'
import type { Habito } from '../base/tipos'
import { useDiarioEntre } from '../base/useDiario'
import { Icone } from '../ui/icones'
import { useVivos, Vazio, Visto } from '../ui/ui'
import { EditarHabito } from './EditarHabito'
import { dispensado } from './folgas'
import { chaveDe } from './regrasHabitos'
import { useDiasTreino, useFolgas, useHabitos, useMarcas } from './useHabitos'
import './habitos.css'

const um = (n: number, unidade: 'dias' | 'semanas') => `${n} ${n === 1 ? unidade.slice(0, -1) : unidade}`
const noMes = (m: { feitos: number; total: number }) => (m.total ? ` · ${m.feitos} de ${m.total} dias` : '')

export function ListaHabitos({ data, soEvitar }: { data: string; soEvitar?: boolean }) {
  const itens = useHabitos(data).filter((x) => (soEvitar ? x.h.evitar : !x.foraDoDia))
  const [editar, setEditar] = useState<Partial<Habito> | null>(null)
  return (
    <>
      {itens.length ? <ul className="lista">{itens.map((x) => x.h.evitar
        ? <li key={x.h.id}><button className="toque" onClick={() => setEditar(x.h)}><strong>{x.h.nome}</strong><span>{um(x.atual, 'dias')} sem falhar · recorde {x.recorde}{noMes(x.mes)} · força {Math.round(x.forca * 100)} %</span></button>
          <button className={`bt mini ${x.feito ? '' : 'perigo'}`} aria-pressed={!x.feito} aria-label={`Falhei: ${x.h.nome}`} onClick={x.tocar}>{x.feito ? 'Falhei?' : 'Falhei'}</button></li>
        : <li key={x.h.id}><Visto feito={x.feito} rotulo={x.h.nome} mudar={x.tocar} />
          <button className="toque" onClick={() => setEditar(x.h)}><strong className={x.feito ? 'riscado' : ''}>{x.h.nome}</strong><span>{(x.livre || x.estado.includes('/')) && `${x.estado} · `}{x.h.cada ? `De ${x.h.cada.dias} em ${x.h.cada.dias} dias · ${x.atual} ${x.atual === 1 ? 'vez seguida' : 'vezes seguidas'}` : `${x.naSemana} de ${x.h.metaSemana} esta semana · ${um(x.atual, x.unidade)} seguid${x.unidade === 'dias' ? 'os' : 'as'}`}{noMes(x.mes)} · força {Math.round(x.forca * 100)} %</span></button></li>)}</ul> : <Vazio texto="Ainda sem hábitos." />}
      {!soEvitar && <button className="bt mini" style={{ marginTop: 12 }} onClick={() => setEditar({})}><Icone nome="mais" tamanho={16} />Hábito</button>}
      {editar && <EditarHabito habito={editar} fechar={() => setEditar(null)} />}
    </>
  )
}

/** Grelha de consistência: cada quadrado aceso é um dia cumprido. */
export function QuadradosMes({ mes }: { mes: string }) {
  const metas = useMetas()
  const dias = diasDoMes(mes)
  const diario = useDiarioEntre(dias[0]!, dias.at(-1)!)
  const habitos = [...useVivos('habitos')].sort((a, b) => a.ordem - b.ordem)
  const comTreino = useDiasTreino()
  const marcas = useMarcas()
  const folgas = useFolgas()
  const deFolga = (d: string) => folgas.has(d)
  const valor = new Map(diario.map((d) => [`${d.data}|${d.chave}`, d.numero]))
  const linhas: { nome: string; feito: (d: string) => boolean; livre?: (d: string) => boolean; semana: number; chave?: string; evitar?: boolean; alvo?: number }[] = [
    { nome: 'Treino', feito: (d) => comTreino.has(d), livre: deFolga, semana: metas.treinosAlvo },
    { nome: `Sono de ${metas.sono} h`, feito: (d) => (valor.get(`${d}|sono`) ?? 0) >= metas.sono, livre: deFolga, semana: 7 },
    { nome: 'Água', feito: (d) => (valor.get(`${d}|agua`) ?? 0) >= metas.copos, livre: deFolga, semana: 7 },
    // A água, o sono e o treino já têm linha própria.
    ...habitos.filter((h) => !h.ligacao || h.ligacao === 'diario' || h.ligacao === 'leitura').map((h) => {
      const dias = new Set(marcas.get(chaveDe(h)))
      return {
        nome: h.nome, semana: h.evitar ? 7 : h.metaSemana, chave: h.ligacao ? undefined : chaveDe(h), evitar: h.evitar, alvo: h.alvo,
        feito: (d: string) => (h.evitar ? d >= (h.desde ?? d) && d <= hoje() && !dias.has(d) : dias.has(d)),
        livre: h.evitar ? undefined : (d: string) => deFolga(d) || dispensado(h, d),
      }
    }),
  ]
  return (
    <div className="quadrados" aria-label={`Consistência em ${nomeMes(mes)}`}>
      {linhas.map((l) => {
        const n = dias.filter(l.feito).length
        // Os dias de folga, de pausa ou fora do ritmo por cumprir não entram na percentagem.
        const livre = (d: string) => !l.feito(d) && !!l.livre?.(d)
        const passados = dias.filter((d) => d <= hoje() && !livre(d)).length
        const esperado = (passados * l.semana) / 7
        return (
          <div key={l.chave ?? l.nome}>
            <div className="linha entre"><span className="corta">{l.nome}</span><span className="nota numero">{n} {n === 1 ? 'dia' : 'dias'}{passados > 0 && ` · ${Math.min(100, Math.round((n / esperado) * 100))} %`}</span></div>
            <div className="fila" style={{ gridTemplateColumns: `repeat(${dias.length}, 1fr)` }}>{dias.map((d) => {
              const f = l.feito(d)
              const props = { className: `q ${f ? 'sim' : livre(d) ? 'folga' : ''} ${d === hoje() ? 'hoje' : ''} ${d > hoje() ? 'futuro' : ''}`, title: `${Number(d.slice(8))}: ${f ? 'cumprido' : livre(d) ? 'não se pede' : 'por cumprir'}` }
              return l.chave && d <= hoje()
                ? <button key={d} {...props} aria-label={`${l.nome}, dia ${Number(d.slice(8))}`} aria-pressed={f} onClick={() => guardarDiario(d, l.chave!, { numero: l.evitar ? (valor.get(`${d}|${l.chave}`) === 1 ? 0 : 1) : f ? 0 : l.alvo || 1 })} />
                : <i key={d} {...props} />
            })}</div>
          </div>
        )
      })}
      <div className="legenda"><span><i style={{ background: 'var(--ouro)' }} />Dia cumprido</span><span><i style={{ background: 'var(--trilho)' }} />Por cumprir</span><span><i className="folga" />Não se pede</span></div>
    </div>
  )
}
