import { useMemo } from 'react'
import { diasDaSemana } from '../base/datas'
import { guardarDiario } from '../base/db'
import { useHistorico } from '../base/historico'
import { useMetas } from '../base/metas'
import { num } from '../base/numeros'
import type { Habito } from '../base/tipos'
import { useDiario } from '../base/useDiario'
import type { NomeIcone } from '../ui/icones'
import { CORES, type Cor } from '../ui/Planta'
import { ir, useVivos } from '../ui/ui'
import { diaTreino, terminados } from './calculo'
import { dispensado, emPausa, foraDoDia } from './folgas'
import { aoTocar, chaveDe, diasFeitos, escreveu, feito, progresso } from './regrasHabitos'
import { forca, semFalhar, sequencia, ultimos30 } from './sequencias'

/** Dias com treino de ginásio ou cardio. */
export function useDiasTreino(): Set<string> {
  const treinos = useVivos('treinos')
  const cardio = useVivos('cardio')
  return useMemo(() => new Set([...terminados(treinos).map(diaTreino), ...cardio.map((c) => c.data)]), [treinos, cardio])
}

/** Dias marcados como de folga. */
export function useFolgas(): Set<string> {
  const { antes, agora } = useHistorico()
  return useMemo(() => new Set([...antes, ...agora].filter((d) => d.chave === 'folga' && d.numero === 1).map((d) => d.data)), [antes, agora])
}

/** Dias cumpridos de cada hábito, desde sempre. */
export function useMarcas(): Map<string, string[]> {
  const habitos = useVivos('habitos')
  const { antes, agora } = useHistorico()
  const { copos, sono } = useMetas()
  const treinos = useDiasTreino()
  const velhas = useMemo(() => diasFeitos(habitos, antes, { copos, sono }, treinos), [habitos, antes, copos, sono, treinos])
  return useMemo(() => {
    const m = new Map(velhas)
    for (const [c, dias] of diasFeitos(habitos, agora, { copos, sono }, new Set())) if (dias.length) m.set(c, [...(m.get(c) ?? []), ...dias])
    return m
  }, [velhas, habitos, agora, copos, sono])
}

export interface ItemHabito {
  h: Habito; cor: Cor; icone: NomeIcone; numero: number; feito: boolean; progresso: number; estado: string
  atual: number; recorde: number; unidade: 'dias' | 'semanas'; naSemana: number; forca: number; tocar: () => void
  /** De folga ou em pausa e por fazer: hoje não se pede. */
  livre: boolean
  /** De x em x dias e hoje não calha: não aparece. */
  foraDoDia: boolean
  mes: { feitos: number; total: number }
}

/** Os hábitos de um dia, já com o progresso, a sequência e o que faz um toque. */
export function useHabitos(data: string): ItemHabito[] {
  const habitos = useVivos('habitos')
  const marcas = useMarcas()
  const diario = useDiario(data)
  const treinos = useDiasTreino()
  const folgas = useFolgas()
  const metas = useMetas()
  const semana = diasDaSemana(data)
  return [...habitos].sort((a, b) => a.ordem - b.ordem).map((h, i) => {
    const dias = marcas.get(chaveDe(h)) ?? []
    const chave = h.ligacao === 'agua' || h.ligacao === 'sono' || h.ligacao === 'leitura' ? h.ligacao : chaveDe(h)
    const alvo = h.ligacao === 'agua' ? metas.copos : h.ligacao === 'sono' ? metas.sono : h.alvo
    const unidade = h.ligacao === 'agua' ? 'copos' : h.ligacao === 'sono' ? 'h' : h.unidade || (h.ligacao === 'leitura' ? 'páginas' : '')
    const n = h.ligacao === 'treino' ? Number(treinos.has(data)) : h.ligacao === 'diario' ? Number([...diario.values()].some(escreveu)) : diario.get(chave)?.numero ?? 0
    const comAlvo = { ...h, alvo }
    const ok = h.evitar ? n !== 1 : feito(comAlvo, n)
    const folga = (d: string) => !h.evitar && (folgas.has(d) || dispensado(h, d))
    const livre = !ok && folga(data)
    const s = h.evitar ? { ...semFalhar(dias, h.desde ?? data, data), unidade: 'dias' as const } : sequencia(dias, h.metaSemana, data, folga)
    return {
      h, cor: CORES.find((c) => c === h.cor) ?? CORES[i % CORES.length]!, icone: (h.icone as NomeIcone) || 'flor', numero: n, feito: ok, progresso: h.evitar ? Number(ok) : progresso(comAlvo, n),
      livre, foraDoDia: !ok && foraDoDia(h, data), mes: ultimos30(dias, data, h.desde ?? data, folga, h.evitar),
      estado: livre ? (emPausa(h, data) ? 'Em pausa' : 'Folga') : alvo ? `${num(n)} / ${num(alvo)} ${unidade}` : ok ? 'Feito' : 'Por fazer', ...s, naSemana: dias.filter((d) => semana.includes(d)).length,
      forca: forca(dias, h.metaSemana, data, h.evitar ? h.desde ?? data : undefined, folga, h.cada?.dias),
      tocar: () => {
        if (h.ligacao === 'agua') guardarDiario(data, 'agua', { numero: n + 1 })
        else if (h.ligacao) ir({ sono: 'saude', treino: 'saude/treinos', diario: 'diario', leitura: 'estante' }[h.ligacao])
        else guardarDiario(data, chave, { numero: h.evitar ? (ok ? 1 : 0) : aoTocar(h, n) })
      },
    }
  })
}
