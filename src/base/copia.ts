import { exportar } from './sync'

const CHAVE = 'vida.ultimaCopia'
const DIAS = 7
const DIA_MS = 86_400_000
/** Dias desde a última exportação neste aparelho; null se nunca se exportou. */
export function diasSemCopia(): number | null {
  const t = localStorage.getItem(CHAVE)
  return t ? Math.floor((Date.now() - Number(t)) / DIA_MS) : null
}
export const copiaAtrasada = () => { const n = diasSemCopia(); return n === null || n >= DIAS }

/** Exporta tudo: no iPhone abre a partilha, no Windows descarrega o ficheiro. */
export async function guardarCopia(comFotos: boolean): Promise<boolean> {
  const nome = `life-planner-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`
  const ficheiro = new File([await exportar(comFotos)], nome, { type: 'application/json' })
  let feito = false
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [ficheiro] })) {
    try {
      await navigator.share({ files: [ficheiro] })
      feito = true
    } catch (e) {
      // O utilizador fechou a partilha: não conta como cópia.
      if ((e as Error).name === 'AbortError') return false
    }
  }
  if (!feito) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(ficheiro)
    a.download = nome
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  }
  localStorage.setItem(CHAVE, String(Date.now()))
  return true
}
