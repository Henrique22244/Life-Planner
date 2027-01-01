export interface Registo {
  id: string
  updatedAt: string
  deletedAt: string | null
}

export type Prioridade = 'Extrema' | 'Alta' | 'Média' | 'Baixa'
export type EstadoTarefa = 'Por fazer' | 'Em curso' | 'Feita'

export type Repete = '' | 'dia' | 'uteis' | 'semana' | 'quinzena' | 'mes' | 'ano'
export interface Passo { texto: string; feito: boolean }

export interface Tarefa extends Registo {
  titulo: string
  prazo: string
  prioridade: Prioridade
  categoria: string
  estado: EstadoTarefa
  notas: string
  /** Ao concluir, cria-se a seguinte. */
  repete?: Repete
  /** Dia do mês pedido, para o 31 voltar a 31 depois de um mês curto. */
  diaMes?: number
  /** Subtarefas. */
  passos?: Passo[]
  /** Dia em que foi concluída; vazio enquanto está por fazer. */
  feitaEm?: string
}

export interface Bloco extends Registo {
  data: string
  inicio: string
  fim: string
  titulo: string
  tipo: 'Foco' | 'Compromisso' | 'Treino' | 'Pessoal'
  /** Os blocos repetidos partilham a mesma série. */
  serie?: string
}

/**
 * Um valor de um dia: água, sono, uma prioridade, um hábito, um passo da rotina.
 * Cada valor é um registo próprio para que registar a água no iPhone e o sono no
 * Windows no mesmo dia não se anulem ao sincronizar.
 */
export interface Diario extends Registo {
  data: string
  chave: string
  numero: number
  texto: string
  /** Numa prioridade, a tarefa a que está ligada. */
  tarefaId?: string
}

export interface Habito extends Registo {
  nome: string
  metaSemana: number
  ordem: number
  /** Hábito a evitar: no diário, `numero: 1` quer dizer que se falhou nesse dia. */
  evitar?: boolean
  /** Desde quando se conta. */
  desde?: string
  icone?: string
  cor?: string
  /** Quantidade por dia; sem alvo, é só feito ou por fazer. */
  alvo?: number
  passo?: number
  unidade?: string
  /** Fica feito sozinho, a partir de outros registos. */
  ligacao?: 'agua' | 'sono' | 'treino' | 'diario' | 'leitura'
  /** Períodos em pausa; `ate` vazio enquanto a pausa dura. */
  pausas?: { de: string; ate: string }[]
  /** Só aparece de `dias` em `dias`, a contar do dia `de`. */
  cada?: { dias: number; de: string }
}

/** Aniversário ou outra data a não esquecer. */
export interface Data extends Registo {
  titulo: string
  data: string
  anual: boolean
}

/** Despesa ou receita que se repete todos os meses, a partir de `desde`. */
export interface Fixa extends Registo {
  tipo: 'receita' | 'despesa'
  categoria: string
  descricao: string
  valor: number
  desde: string
}

export interface Livro extends Registo {
  titulo: string
  autor: string
  paginas: number | null
  /** Página em que se vai. */
  pagina: number
  estado: 'Lido' | 'A ler' | 'Por ler'
  inicio: string
  /** Vazio enquanto não se acaba. */
  fim: string
  /** 1 a 5; 0 é sem nota. */
  nota: number
  resumo: string
  frase: string
  cor: string
}

export interface Sonho extends Registo {
  objetivoId: string
  legenda: string
  /** Imagem reduzida, em data URL. */
  imagem: string
}

export type FonteObjetivo =
  | 'manual' | 'patrimonio' | 'investido' | 'treinos' | 'cardio' | 'livros'
  | 'peso' | 'cintura' | 'peito' | 'braco' | 'coxa'

export interface Objetivo extends Registo {
  titulo: string
  area: string
  ano: number
  /** 0 = objetivo do ano inteiro; 1 a 4 = trimestre. */
  trimestre: number
  prazo: string
  estado: 'Proposta' | 'Aceite' | 'Em curso' | 'Feito'
  comoSei: string
  fonte: FonteObjetivo
  partida: number
  alvo: number
  unidade: string
  valorManual: number
}

export interface Marco extends Registo {
  titulo: string
  area: string
  data: string
  feito: boolean
}

export interface Semana extends Registo {
  /** Segunda-feira da semana. */
  inicio: string
  ecra: number | null
  /** Total escrito à semana antes de o foco se preencher por dia. Só conta se a semana não tiver dias. */
  foco: number | null
  catering: number | null
  explicacoes: number | null
  casamento: boolean
  notas: string
}

export interface Texto extends Registo {
  chave: string
  titulo: string
  conteudo: string
  ordem: number
}

export interface Movimento extends Registo {
  tipo: 'receita' | 'despesa'
  natureza: 'fixa' | 'variavel' | ''
  categoria: string
  descricao: string
  origem: string
  valor: number
  data: string
  viagemId: string
}

export interface Carteira extends Registo {
  nome: string
  tipo: string
  cashback: boolean
}

export interface Ativo extends Registo {
  carteiraId: string
  nome: string
  ticker: string
  preco: number
  precoEm: string
}

export interface Aporte extends Registo {
  ativoId: string
  data: string
  valor: number
  unidades: number
}

export interface Dividendo extends Registo {
  ativoId: string
  data: string
  valor: number
  nota: string
}

/** Fecho de um mês. O id depende só do mês, para não haver dois fechos iguais. */
export interface Mes extends Registo {
  mes: string
  conta: number | null
  /** Soma dos valores finais dos ativos. Os que estavam por guardar contam pelo valor desse momento. */
  posicoes: number | null
  /** Valor final guardado de cada ativo, por id. Falta nos meses que só têm o total. */
  valores?: Record<string, number>
  patrimonioManual: number | null
  notas: string
}

export interface Definicao extends Registo {
  chave: string
  valor: unknown
}

export interface ExercicioProprio extends Registo {
  nome: string
  musculo: string
  secundarios: string[]
  equipamento: string
}

export interface ItemPlano {
  exercicioId: string
  series: number
  reps: number
  kg: number
  descanso: number
}

export interface Plano extends Registo {
  nome: string
  itens: ItemPlano[]
  notas: string
}

export type TipoSerie = 'Normal' | 'Aquecimento' | 'Drop set' | 'Falha'

export interface Serie {
  tipo: TipoSerie
  kg: number
  reps: number
  feita: boolean
}

export interface ItemTreino {
  exercicioId: string
  descanso: number
  series: Serie[]
}

export interface Treino extends Registo {
  nome: string
  planoId: string
  inicio: string
  /** Vazio enquanto o treino está a decorrer. */
  fim: string
  itens: ItemTreino[]
  notas: string
}

export interface Cardio extends Registo {
  data: string
  tipo: string
  minutos: number
  km: number
  pulsacao: number
}

export interface Medida extends Registo {
  data: string
  peso: number | null
  cintura: number | null
  peito: number | null
  braco: number | null
  coxa: number | null
}

export interface Cidade {
  nome: string
  pais: string
  lat: number
  lng: number
}

export interface Viagem extends Registo {
  nome: string
  inicio: string
  fim: string
  visitada: boolean
  cidades: Cidade[]
  alojamento: string
  transporte: string
  orcamento: number
  notas: string
}

export interface ItemViagem extends Registo {
  viagemId: string
  tipo: 'plano' | 'levar'
  data: string
  hora: string
  texto: string
  detalhe: string
  feito: boolean
  ordem: number
}

export interface Foto extends Registo {
  viagemId: string
  legenda: string
  /** Imagem reduzida, em data URL, para caber no ficheiro JSON. */
  imagem: string
}
