import { guardarDiario } from '../base/db'
import { useDiario } from '../base/useDiario'

export const HUMORES = ['Péssimo', 'Em baixo', 'Assim-assim', 'Bem', 'Ótimo']
const TONS = ['azul', 'lilas', 'menta', 'sol', 'terra'] as const
const BOCAS = ['M13 28q7-8 14 0', 'M14 27q6-4 12 0', 'M14 26h12', 'M13 24q7 6 14 0', 'M12 23q8 11 16 0z']

export const Cara = ({ n, tamanho = 40 }: { n: number; tamanho?: number }) => (
  <svg className="cara" data-cor={TONS[n - 1]} width={tamanho} height={tamanho} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" /><path d="M14 16v1M26 16v1" /><path d={BOCAS[n - 1]} /></svg>
)

export function EscolherHumor({ data }: { data: string }) {
  const atual = useDiario(data).get('humor')?.numero
  return (
    <div className="humores" role="group" aria-label="Como te sentes">{HUMORES.map((nome, i) => (
      <button key={nome} aria-pressed={atual === i + 1} onClick={() => guardarDiario(data, 'humor', { numero: atual === i + 1 ? 0 : i + 1 })}><Cara n={i + 1} />{nome}</button>
    ))}</div>
  )
}
