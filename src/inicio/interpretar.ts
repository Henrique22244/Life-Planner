import { deIso, iso, somarDias } from '../base/datas'

export type Pedido =
  | { tipo: 'despesa' | 'receita'; valor: number; categoria: string; descricao: string; data: string }
  | { tipo: 'agua'; copos: number }
  | { tipo: 'tarefa'; titulo: string; prazo: string }
  | { tipo: 'bloco'; titulo: string; data: string; inicio: string; fim: string }

const semAcentos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
const PALAVRAS: [string, RegExp][] = [
  ['Restaurantes', /\b(cafe|almoco|jantar|restaurante|lanche|pastelaria|pizza)\b/],
  ['Supermercado', /\b(supermercado|continente|pingo doce|lidl|aldi|mercadona|auchan|compras)\b/],
  ['Transportes', /\b(gasolina|gasoleo|combustivel|uber|bolt|comboio|metro|autocarro|portagem|estacionamento)\b/],
  ['Saúde', /\b(farmacia|consulta|medico|dentista)\b/],
  ['Lazer', /\b(cinema|concerto|bilhete|jogo)\b/],
  ['Subscrições', /\b(netflix|spotify|subscricao)\b/],
  ['Telefone', /\b(telemovel|telefone|internet)\b/],
  ['Casa', /\b(renda|luz|eletricidade|gas)\b/],
]

/** Percebe frases como «café 1,20», «estudar sexta 15h» ou «2 copos». Funciona sem internet, por regras. */
export function interpretar(frase: string, hoje: string, categorias: { receita: string[]; despesa: string[] }): Pedido | null {
  let original = frase.normalize('NFC').trim().replace(/\s+/g, ' ')
  if (!original) return null
  // `n` tem o mesmo comprimento que `original`: o que se tira de um tira-se do outro.
  let n = semAcentos(original.toLowerCase())
  const inteira = n

  const agua = n.match(/^(?:(\d+) ?)?(copos?|garrafas?)(?: de agua)?$|^agua$/)
  if (agua) return { tipo: 'agua', copos: (Number(agua[1]) || 1) * (agua[2]?.startsWith('garrafa') ? 2 : 1) }

  const tirar = (re: RegExp) => {
    const m = n.match(re)
    if (m) {
      const fim = m.index! + m[0].length
      n = `${n.slice(0, m.index)} ${n.slice(fim)}`
      original = `${original.slice(0, m.index)} ${original.slice(fim)}`
    }
    return m
  }

  let data = ''
  let m: RegExpMatchArray | null
  if ((m = tirar(/\b(?:(?:ate|para) )?(depois de amanha|amanha|hoje|ontem)\b/))) {
    data = somarDias(hoje, { 'depois de amanha': 2, amanha: 1, hoje: 0, ontem: -1 }[m[1]!]!)
  } else if ((m = tirar(/\b(?:(?:na|no|ate|para) )?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:[- ]feira)?\b/))) {
    data = somarDias(hoje, (SEMANA.indexOf(m[1]!) - deIso(hoje).getDay() + 7) % 7)
  } else if ((m = tirar(/\b(?:(?:no dia|dia|ate|para|em) )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/))) {
    const em = (ano: number) => `${ano}-${m![2]!.padStart(2, '0')}-${m![1]!.padStart(2, '0')}`
    const ano = Number(hoje.slice(0, 4))
    data = m[3] ? em(Number(m[3])) : em(ano) >= hoje ? em(ano) : em(ano + 1)
  } else if ((m = tirar(/\b(?:(?:no|ate|para|ate ao) )?dia (\d{1,2})\b/))) {
    const d = deIso(hoje)
    if (Number(m[1]) < d.getDate()) d.setMonth(d.getMonth() + 1, 1)
    d.setDate(Number(m[1]))
    data = iso(d)
  }
  if (data && iso(deIso(data)) !== data) data = ''

  const hora = (h: string, min = '00') => (Number(h) < 24 && Number(min) < 60 ? `${h.padStart(2, '0')}:${min}` : '')
  let inicio = ''
  let fim = ''
  if ((m = tirar(/\b(?:das )?(\d{1,2})(?:h(\d{2})?|:(\d{2}))? ?(?:-|–|as|ate) ?(?:as )?(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?![a-z0-9])/))) {
    inicio = hora(m[1]!, m[2] ?? m[3])
    fim = hora(m[4]!, m[5] ?? m[6])
  } else if ((m = tirar(/(?:\bas )?\b(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?![a-z0-9])/))) {
    inicio = hora(m[1]!, m[2] ?? m[3])
  }
  if (inicio && fim <= inicio) fim = Number(inicio.slice(0, 2)) === 23 ? '23:59' : hora(String(Number(inicio.slice(0, 2)) + 1), inicio.slice(3))

  const verbo = n.trim().match(/^(gastei|paguei|recebi|receita)\b/)?.[1]
  const conhecida = PALAVRAS.find(([c, re]) => categorias.despesa.includes(c) && re.test(inteira))?.[0]
  const nomeada = (lista: string[]) => lista.find((c) => c !== 'Outros' && inteira.includes(semAcentos(c.toLowerCase())))
  const dinheiro = tirar(/€ ?(\d+(?:[.,]\d{1,2})?)/) ?? tirar(/\b(\d+(?:[.,]\d{1,2})?) ?(?:€|euros?\b|eur\b)/)
    // Sem «€», um número só é dinheiro se não houver horas e a frase o der a entender.
    ?? (inicio ? null : tirar(/\b(\d+[.,]\d{1,2})\b/) ?? (verbo || conhecida || nomeada(categorias.despesa) ? tirar(/\b(\d+)\b/) : null))

  const LIGACOES = /^(?:(?:em|no|na|de|do|da|com|às|até) )+|(?: (?:em|no|na|de|do|da|com|às|até))+$/gi
  let resto = original.replace(/\s+/g, ' ').trim().replace(/^(gastei|paguei|recebi|receita)\b\s*/i, '').replace(LIGACOES, '').trim()
  resto = resto.charAt(0).toUpperCase() + resto.slice(1)

  if (dinheiro) {
    const tipo = verbo === 'recebi' || verbo === 'receita' ? 'receita' : 'despesa'
    const lista = categorias[tipo]
    const categoria = (tipo === 'receita' ? nomeada(lista) ?? (/salario|ordenado/.test(inteira) ? lista.find((c) => c === 'Salário') : undefined) : conhecida ?? nomeada(lista))
      ?? lista.find((c) => c === 'Outros') ?? lista[0] ?? 'Outros'
    return { tipo, valor: Number(dinheiro[1]!.replace(',', '.')), categoria, descricao: resto, data: data || hoje }
  }
  if (inicio) return { tipo: 'bloco', titulo: resto || 'Bloco', data: data || hoje, inicio, fim }
  return resto ? { tipo: 'tarefa', titulo: resto, prazo: data } : null
}
