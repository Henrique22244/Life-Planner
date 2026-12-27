import { diasEntre, somarDias } from '../base/datas'
import type { Viagem } from '../base/tipos'

/** Conta como visitada se foi marcada ou se a data de fim já passou. */
export const foiVisitada = (v: Viagem, dia: string) => v.visitada || (!!v.inicio && (v.fim || v.inicio) < dia)
export const paisesVisitados = (vs: Viagem[], dia: string) => new Set(vs.filter((v) => foiVisitada(v, dia)).flatMap((v) => v.cidades.map((c) => c.pais)))

export function diasDaViagem(v: Viagem): string[] {
  if (!v.inicio) return []
  const n = Math.min(60, Math.max(0, diasEntre(v.inicio, v.fim || v.inicio)))
  return Array.from({ length: n + 1 }, (_, i) => somarDias(v.inicio, i))
}

/** Lê um plano escrito à mão: uma atividade por linha, com a hora no início se houver. */
export function lerPlano(texto: string): { hora: string; texto: string }[] {
  return texto.split('\n').map((l) => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean).map((l) => {
    const m = /^([01]?\d|2[0-3])[:h]([0-5]\d)?(?=\s|$|-|–)\s*[-–]?\s*(.*)$/i.exec(l)
    return m && m[3] ? { hora: `${m[1]!.padStart(2, '0')}:${m[2] ?? '00'}`, texto: m[3] } : { hora: '', texto: l }
  })
}
