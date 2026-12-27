import { useSyncExternalStore } from 'react'

/** Um cronómetro de cada vez, guardado neste aparelho para sobreviver a fechar a app. */
export interface Cronometro { id: string; data: string; inicio: number }
const CHAVE = 'vida.cronometro'
const ouvintes = new Set<() => void>()
const texto = () => localStorage.getItem(CHAVE) ?? ''
export function definirCronometro(c: Cronometro | null) {
  if (c) localStorage.setItem(CHAVE, JSON.stringify(c))
  else localStorage.removeItem(CHAVE)
  ouvintes.forEach((f) => f())
}
export function useCronometro(): Cronometro | null {
  const t = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, texto)
  return t ? JSON.parse(t) : null
}
