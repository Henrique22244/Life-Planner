// As datas dos registos são texto AAAA-MM-DD, na hora local.
const p2 = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const hoje = () => iso(new Date())
export const deIso = (s: string) => new Date(`${s}T12:00:00`)
export function somarDias(s: string, n: number): string {
  const d = deIso(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const diasEntre = (a: string, b: string) => Math.round((deIso(b).getTime() - deIso(a).getTime()) / 86_400_000)
export const segunda = (s: string) => somarDias(s, -((deIso(s).getDay() + 6) % 7))
export const diasDaSemana = (s: string) => Array.from({ length: 7 }, (_, i) => somarDias(segunda(s), i))
export const diasDoMes = (mes: string) => {
  const [a, m] = mes.split('-').map(Number) as [number, number]
  return Array.from({ length: new Date(a, m, 0).getDate() }, (_, i) => `${mes}-${p2(i + 1)}`)
}
export const mesesDoAno = (ano: number) => Array.from({ length: 12 }, (_, i) => `${ano}-${p2(i + 1)}`)
export const trimestreDe = (s: string) => Math.floor((Number(s.slice(5, 7)) - 1) / 3) + 1

const f = (o: Intl.DateTimeFormatOptions) => {
  const x = new Intl.DateTimeFormat('pt-PT', o)
  return (s: string) => x.format(deIso(s))
}
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const dataCurta = f({ day: '2-digit', month: '2-digit' })
export const dataCompleta = f({ day: '2-digit', month: '2-digit', year: 'numeric' })
export const dataLonga = (s: string) => maiuscula(f({ weekday: 'long', day: 'numeric', month: 'long' })(s))
export const diaSemana = (s: string) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][deIso(s).getDay()]!
export const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const LONGOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
export const nomeMes = (mes: string) => `${LONGOS[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`
export function faltam(s: string): string {
  const n = diasEntre(hoje(), s)
  if (n === 0) return 'hoje'
  if (n === 1) return 'amanhã'
  if (n === -1) return 'ontem'
  return n > 0 ? `faltam ${n} dias` : `há ${-n} dias`
}
