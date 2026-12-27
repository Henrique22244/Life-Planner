export const eur = (v: number | null | undefined, casas = 2) =>
  v === null || v === undefined ? '—'
    : v.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: 'always' } as Intl.NumberFormatOptions)
export const num = (v: number | null | undefined, casas = 1) =>
  v === null || v === undefined ? '—' : v.toLocaleString('pt-PT', { maximumFractionDigits: casas })
export const pct = (v: number | null | undefined, casas = 0) => (v === null || v === undefined ? '—' : `${num(v, casas)} %`)
export const soma = <X,>(xs: readonly X[], f: (x: X) => number) => xs.reduce((s, x) => s + f(x), 0)
/** Lê um número escrito com vírgula ou ponto. Vazio devolve null. */
export function lerNumero(s: string): number | null {
  const limpo = s.trim().replace(/\s|€/g, '').replace(',', '.')
  if (!limpo) return null
  const n = Number(limpo)
  return Number.isFinite(n) ? n : null
}
export const duracao = (seg: number) => {
  const s = Math.max(0, Math.floor(seg))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}
export const horasMin = (h: number) => {
  const m = Math.round(h * 60)
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
}
