import { somarDias } from '../base/datas'
import type { Habito } from '../base/tipos'

type Pausas = NonNullable<Habito['pausas']>

export const emPausa = (h: Pick<Habito, 'pausas'>, d: string) => !!h.pausas?.some((p) => d >= p.de && (!p.ate || d <= p.ate))

/** Liga ou desliga a pausa a partir de `dia`. */
export function mudarPausa(pausas: Pausas = [], ligar: boolean, dia: string): Pausas {
  const aberta = pausas.find((p) => !p.ate)
  if (ligar) return aberta ? pausas : [...pausas, { de: dia, ate: '' }]
  const ontem = somarDias(dia, -1)
  return pausas.flatMap((p) => (p !== aberta ? [p] : p.de <= ontem ? [{ de: p.de, ate: ontem }] : []))
}
