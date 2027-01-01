import type { Musculo } from './biblioteca'

/**
 * Dias até cada músculo recuperar de um treino exigente. As provas, e onde elas faltam,
 * estão em docs/recuperacao-muscular.md.
 */
export const DIAS_RECUPERACAO: Record<Musculo, number> = {
  Peito: 4, Posteriores: 4, Lombar: 4,
  Costas: 3, Trapézio: 3, Ombros: 3, Bíceps: 3, Tríceps: 3, Antebraço: 3, Abdominais: 3, Oblíquos: 3,
  Glúteos: 3, Quadríceps: 3, Adutores: 3, Abdutores: 3,
  Gémeos: 2,
}
export const diasDe = (musculo: string) => DIAS_RECUPERACAO[musculo as Musculo] ?? 3
