const DESENHOS = {
  inicio: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  planeador: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4',
  saude: 'M3 12h4l2.5-6 5 12 2.5-6h4',
  financas: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7',
  viagens: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  definicoes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  mais: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  fechar: 'M6 6l12 12M18 6L6 18',
  visto: 'M5 12.5l4.5 4.5L19 7.5',
  esquerda: 'M15 5l-7 7 7 7',
  direita: 'M9 5l7 7-7 7',
  lua: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  gota: 'M12 3s6.5 6.8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.500 9.800 12 3 12 3z',
  haltere: 'M7 7v10M4 9.500v5M17 7v10M20 9.500v5M7 12h10',
  alvo: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  relogio: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v4.500l3 2',
  apagar: 'M9 6H20v12H9l-6-6zM12.500 9.500l5 5M17.500 9.500l-5 5',
  lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  foto: 'M4 7h4l1.500-2h5L16 7h4v12H4zM12 16a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',
  corrida: 'M13 5.500a1.500 1.500 0 1 0 3 0 1.500 1.500 0 0 0-3 0zM6 11l4-3 4 1 1.500 3H19M12 9l-2 5 4 2v5M9.500 15L7 19H4',
} as const
export type NomeIcone = keyof typeof DESENHOS

export const Icone = ({ nome, tamanho = 20 }: { nome: NomeIcone; tamanho?: number }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={DESENHOS[nome]} />
  </svg>
)
