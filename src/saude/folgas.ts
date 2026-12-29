import { diasEntre, somarDias } from '../base/datas'
import type { Habito } from '../base/tipos'

type Pausas = NonNullable<Habito['pausas']>

export const emPausa = (h: Pick<Habito, 'pausas'>, d: string) => !!h.pausas?.some((p) => d >= p.de && (!p.ate || d <= p.ate))

/** Num hábito de x em x dias, os dias em que não calha. */
export const foraDoDia = (h: Pick<Habito, 'cada'>, d: string) => !!h.cada && (d < h.cada.de || diasEntre(h.cada.de, d) % h.cada.dias !== 0)

/** Próximo dia, depois de `d`, em que calha um hábito de x em x dias. */
export const proximaVez = ({ dias, de }: NonNullable<Habito['cada']>, d: string) => (d < de ? de : somarDias(d, dias - (diasEntre(de, d) % dias)))

/** Dias em que o hábito não se pede: em pausa ou fora do ritmo. */
export const dispensado = (h: Pick<Habito, 'pausas' | 'cada'>, d: string) => emPausa(h, d) || foraDoDia(h, d)

/** Liga ou desliga a pausa a partir de `dia`. */
export function mudarPausa(pausas: Pausas = [], ligar: boolean, dia: string): Pausas {
  const aberta = pausas.find((p) => !p.ate)
  if (ligar) return aberta ? pausas : [...pausas, { de: dia, ate: '' }]
  const ontem = somarDias(dia, -1)
  return pausas.flatMap((p) => (p !== aberta ? [p] : p.de <= ontem ? [{ de: p.de, ate: ontem }] : []))
}
