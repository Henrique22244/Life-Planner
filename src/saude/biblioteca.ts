import type { ExercicioProprio } from '../base/tipos'

export const MUSCULOS = [
  'Peito', 'Costas', 'Trapézio', 'Lombar', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraço',
  'Abdominais', 'Oblíquos', 'Glúteos', 'Quadríceps', 'Posteriores', 'Adutores', 'Abdutores', 'Gémeos',
] as const
export type Musculo = (typeof MUSCULOS)[number]
export const EQUIPAMENTOS = ['Barra', 'Halteres', 'Máquina', 'Cabo', 'Peso do corpo', 'Kettlebell', 'Elástico', 'Outro'] as const

export interface Exercicio {
  id: string
  nome: string
  musculo: string
  secundarios: string[]
  equipamento: string
}

// nome | músculo principal | secundários | equipamento
const LISTA = `
Supino plano com barra|Peito|Tríceps,Ombros|Barra
Supino plano com halteres|Peito|Tríceps,Ombros|Halteres
Supino inclinado com barra|Peito|Ombros,Tríceps|Barra
Supino inclinado com halteres|Peito|Ombros,Tríceps|Halteres
Supino declinado com barra|Peito|Tríceps|Barra
Supino declinado com halteres|Peito|Tríceps|Halteres
Supino na Smith|Peito|Tríceps,Ombros|Máquina
Supino inclinado na Smith|Peito|Ombros,Tríceps|Máquina
Press de peito na máquina|Peito|Tríceps,Ombros|Máquina
Press inclinado na máquina|Peito|Ombros,Tríceps|Máquina
Aberturas com halteres|Peito|Ombros|Halteres
Aberturas inclinadas com halteres|Peito|Ombros|Halteres
Aberturas na máquina (peck deck)|Peito||Máquina
Cruzamento de cabos|Peito|Ombros|Cabo
Cruzamento de cabos de baixo para cima|Peito|Ombros|Cabo
Flexões|Peito|Tríceps,Ombros|Peso do corpo
Flexões inclinadas|Peito|Tríceps|Peso do corpo
Flexões com os pés elevados|Peito|Ombros,Tríceps|Peso do corpo
Fundos nas paralelas para peito|Peito|Tríceps,Ombros|Peso do corpo
Pullover com haltere|Peito|Costas|Halteres
Elevações pronadas|Costas|Bíceps|Peso do corpo
Elevações supinadas|Costas|Bíceps|Peso do corpo
Elevações com pega neutra|Costas|Bíceps|Peso do corpo
Elevações assistidas na máquina|Costas|Bíceps|Máquina
Puxada alta à frente|Costas|Bíceps|Cabo
Puxada alta com pega fechada|Costas|Bíceps|Cabo
Puxada alta com pega neutra|Costas|Bíceps|Cabo
Puxada unilateral no cabo|Costas|Bíceps|Cabo
Pulldown de braços esticados|Costas|Tríceps|Cabo
Remada curvada com barra|Costas|Bíceps,Lombar|Barra
Remada curvada supinada|Costas|Bíceps,Lombar|Barra
Remada Pendlay|Costas|Bíceps,Lombar|Barra
Remada unilateral com haltere|Costas|Bíceps|Halteres
Remada com halteres apoiado no banco|Costas|Bíceps,Trapézio|Halteres
Remada baixa no cabo|Costas|Bíceps|Cabo
Remada baixa com pega aberta|Costas|Trapézio,Bíceps|Cabo
Remada na máquina|Costas|Bíceps|Máquina
Remada em T|Costas|Bíceps,Lombar|Barra
Remada invertida|Costas|Bíceps|Peso do corpo
Peso morto|Lombar|Glúteos,Posteriores,Costas,Trapézio|Barra
Peso morto com barra hexagonal|Quadríceps|Glúteos,Lombar,Trapézio|Barra
Peso morto sumo|Glúteos|Adutores,Posteriores,Lombar|Barra
Rack pull|Lombar|Trapézio,Glúteos|Barra
Hiperextensões lombares|Lombar|Glúteos,Posteriores|Peso do corpo
Bom dia com barra|Lombar|Posteriores,Glúteos|Barra
Super-homem|Lombar|Glúteos|Peso do corpo
Encolhimentos com barra|Trapézio|Antebraço|Barra
Encolhimentos com halteres|Trapézio|Antebraço|Halteres
Encolhimentos na Smith|Trapézio|Antebraço|Máquina
Remada alta com barra|Trapézio|Ombros|Barra
Remada alta no cabo|Trapézio|Ombros|Cabo
Face pull|Ombros|Trapézio|Cabo
Press militar com barra|Ombros|Tríceps|Barra
Press de ombros com halteres sentado|Ombros|Tríceps|Halteres
Press de ombros com halteres em pé|Ombros|Tríceps|Halteres
Press Arnold|Ombros|Tríceps|Halteres
Press de ombros na máquina|Ombros|Tríceps|Máquina
Press de ombros na Smith|Ombros|Tríceps|Máquina
Push press|Ombros|Tríceps,Quadríceps|Barra
Elevações laterais com halteres|Ombros||Halteres
Elevações laterais no cabo|Ombros||Cabo
Elevações laterais na máquina|Ombros||Máquina
Elevações frontais com halteres|Ombros||Halteres
Elevações frontais com disco|Ombros||Outro
Elevações frontais no cabo|Ombros||Cabo
Pássaro com halteres (deltoide posterior)|Ombros|Trapézio|Halteres
Pássaro na máquina (deltoide posterior)|Ombros|Trapézio|Máquina
Pássaro no cabo (deltoide posterior)|Ombros|Trapézio|Cabo
Rotação externa no cabo|Ombros||Cabo
Curl de bíceps com barra|Bíceps|Antebraço|Barra
Curl com barra EZ|Bíceps|Antebraço|Barra
Curl alternado com halteres|Bíceps|Antebraço|Halteres
Curl inclinado com halteres|Bíceps||Halteres
Curl martelo|Bíceps|Antebraço|Halteres
Curl martelo com corda no cabo|Bíceps|Antebraço|Cabo
Curl concentrado|Bíceps||Halteres
Curl no banco Scott|Bíceps||Barra
Curl de bíceps na máquina|Bíceps||Máquina
Curl de bíceps no cabo|Bíceps|Antebraço|Cabo
Curl Bayesian no cabo|Bíceps||Cabo
Curl spider|Bíceps||Halteres
Extensão de tríceps com corda|Tríceps||Cabo
Extensão de tríceps com barra no cabo|Tríceps||Cabo
Extensão de tríceps unilateral no cabo|Tríceps||Cabo
Extensão de tríceps acima da cabeça no cabo|Tríceps||Cabo
Extensão de tríceps acima da cabeça com haltere|Tríceps||Halteres
Tríceps testa com barra EZ|Tríceps||Barra
Tríceps testa com halteres|Tríceps||Halteres
Supino com pega fechada|Tríceps|Peito,Ombros|Barra
Fundos nas paralelas para tríceps|Tríceps|Peito,Ombros|Peso do corpo
Fundos no banco|Tríceps|Ombros|Peso do corpo
Fundos na máquina|Tríceps|Peito|Máquina
Kickback de tríceps|Tríceps||Halteres
Flexões diamante|Tríceps|Peito|Peso do corpo
Curl de punho|Antebraço||Barra
Curl de punho invertido|Antebraço||Barra
Curl invertido com barra|Antebraço|Bíceps|Barra
Passeio do agricultor|Antebraço|Trapézio,Abdominais|Halteres
Suspensão na barra|Antebraço|Costas|Peso do corpo
Agachamento livre com barra|Quadríceps|Glúteos,Lombar|Barra
Agachamento frontal|Quadríceps|Glúteos,Abdominais|Barra
Agachamento na Smith|Quadríceps|Glúteos|Máquina
Agachamento hack na máquina|Quadríceps|Glúteos|Máquina
Agachamento goblet|Quadríceps|Glúteos|Halteres
Agachamento pendular|Quadríceps|Glúteos|Máquina
Agachamento búlgaro|Quadríceps|Glúteos|Halteres
Agachamento com peso do corpo|Quadríceps|Glúteos|Peso do corpo
Agachamento sumo com haltere|Adutores|Glúteos,Quadríceps|Halteres
Prensa de pernas|Quadríceps|Glúteos|Máquina
Prensa de pernas unilateral|Quadríceps|Glúteos|Máquina
Extensão de pernas|Quadríceps||Máquina
Lunges a andar|Quadríceps|Glúteos|Halteres
Lunges para trás|Quadríceps|Glúteos|Halteres
Lunges com barra|Quadríceps|Glúteos|Barra
Subida ao banco|Quadríceps|Glúteos|Halteres
Agachamento sissy|Quadríceps||Peso do corpo
Cadeira na parede|Quadríceps||Peso do corpo
Peso morto romeno com barra|Posteriores|Glúteos,Lombar|Barra
Peso morto romeno com halteres|Posteriores|Glúteos,Lombar|Halteres
Peso morto romeno unilateral|Posteriores|Glúteos|Halteres
Flexão de pernas deitado|Posteriores||Máquina
Flexão de pernas sentado|Posteriores||Máquina
Flexão de pernas em pé|Posteriores||Máquina
Curl nórdico|Posteriores||Peso do corpo
Hip thrust com barra|Glúteos|Posteriores|Barra
Hip thrust na máquina|Glúteos|Posteriores|Máquina
Ponte de glúteos|Glúteos|Posteriores|Peso do corpo
Kickback de glúteos no cabo|Glúteos||Cabo
Pull-through no cabo|Glúteos|Posteriores|Cabo
Balanço com kettlebell|Glúteos|Posteriores,Lombar|Kettlebell
Adução de ancas na máquina|Adutores||Máquina
Adução de ancas no cabo|Adutores||Cabo
Abdução de ancas na máquina|Abdutores|Glúteos|Máquina
Abdução de ancas no cabo|Abdutores|Glúteos|Cabo
Passos laterais com elástico|Abdutores|Glúteos|Elástico
Elevação de gémeos em pé|Gémeos||Máquina
Elevação de gémeos sentado|Gémeos||Máquina
Elevação de gémeos na prensa|Gémeos||Máquina
Elevação de gémeos com halteres|Gémeos||Halteres
Elevação de gémeos unilateral|Gémeos||Peso do corpo
Abdominal crunch|Abdominais||Peso do corpo
Crunch no cabo|Abdominais||Cabo
Crunch na máquina|Abdominais||Máquina
Crunch no banco declinado|Abdominais||Peso do corpo
Elevação de pernas suspenso|Abdominais|Oblíquos|Peso do corpo
Elevação de joelhos suspenso|Abdominais|Oblíquos|Peso do corpo
Elevação de pernas deitado|Abdominais||Peso do corpo
Prancha|Abdominais|Oblíquos,Lombar|Peso do corpo
Roda abdominal|Abdominais|Costas|Outro
Dead bug|Abdominais||Peso do corpo
Escalador|Abdominais|Ombros,Quadríceps|Peso do corpo
Prancha lateral|Oblíquos|Abdominais|Peso do corpo
Rotação russa|Oblíquos|Abdominais|Peso do corpo
Woodchopper no cabo|Oblíquos|Abdominais|Cabo
Press Pallof|Oblíquos|Abdominais|Cabo
Inclinação lateral com haltere|Oblíquos||Halteres
Bicicleta abdominal|Oblíquos|Abdominais|Peso do corpo
Burpees|Quadríceps|Peito,Ombros,Abdominais|Peso do corpo
Thruster com barra|Quadríceps|Ombros,Glúteos,Tríceps|Barra
Power clean|Trapézio|Glúteos,Quadríceps,Ombros|Barra
Salto para a caixa|Quadríceps|Glúteos,Gémeos|Outro`

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const INCLUIDOS: Exercicio[] = LISTA.trim().split('\n').map((l) => {
  const [nome, musculo, sec, equipamento] = l.split('|') as [string, string, string, string]
  return { id: slug(nome), nome, musculo, secundarios: sec ? sec.split(',') : [], equipamento }
})

export const biblioteca = (proprios: ExercicioProprio[]): Map<string, Exercicio> =>
  new Map([...INCLUIDOS, ...proprios].map((e) => [e.id, e]))

/** Pesquisa sem acentos e por qualquer ordem de palavras. */
export function procurar(todos: Iterable<Exercicio>, texto: string, musculo: string): Exercicio[] {
  const palavras = slug(texto).split('-').filter(Boolean)
  return [...todos]
    .filter((e) => (!musculo || e.musculo === musculo) && palavras.every((p) => slug(`${e.nome} ${e.musculo} ${e.equipamento}`).includes(p)))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))
}
