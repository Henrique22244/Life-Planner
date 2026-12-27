import { useSyncExternalStore } from 'react'

/** Aspeto deste aparelho: creme de dia ou ameixa à noite. Não segue na sincronização. */
export type Tema = 'creme' | 'noite'
const CORES: Record<Tema, string> = { creme: '#f5efdf', noite: '#17151f' }
const ouvintes = new Set<() => void>()
export const temaAtual = (): Tema => (localStorage.getItem('vida.tema') === 'noite' ? 'noite' : 'creme')
export function aplicarTema(t = temaAtual()) {
  localStorage.setItem('vida.tema', t)
  document.documentElement.dataset.tema = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', CORES[t])
  ouvintes.forEach((f) => f())
}
export const useTema = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, temaAtual)
