import { hoje } from '../base/datas'
import { alterar, db, guardarDiario } from '../base/db'
import type { Livro } from '../base/tipos'
import { uuidDe } from '../base/uuid'
import { CORES, type Cor } from '../ui/Planta'

/** Número sempre igual para o mesmo livro: dá-lhe altura e cor próprias sem as guardar. */
const semente = (id: string) => [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7)

/** Lombada em píxeis: a grossura vem das páginas, a altura varia um pouco de livro para livro. */
export function lombada(l: Pick<Livro, 'id' | 'paginas' | 'cor'>): { largura: number; altura: number; cor: Cor; faixa: number } {
  const n = semente(l.id)
  return {
    largura: Math.round(Math.max(28, Math.min(58, 22 + (l.paginas ?? 250) / 14))), altura: 148 + (n % 6) * 6,
    cor: CORES.find((c) => c === l.cor) ?? CORES[(n >>> 5) % CORES.length]!, faixa: (n >>> 9) % 3,
  }
}

export const lidoEntre = (l: Livro) => (l.paginas ? Math.min(1, l.pagina / l.paginas) : 0)

/** Livros lidos por ano, do mais recente para o mais antigo; em cada ano, pela ordem em que acabaram. */
export function porAno(livros: Livro[]): [ano: string, livros: Livro[]][] {
  const m = new Map<string, Livro[]>()
  for (const l of livros.filter((x) => x.estado === 'Lido').sort((a, b) => a.fim.localeCompare(b.fim))) {
    const ano = l.fim.slice(0, 4)
    m.set(ano, [...(m.get(ano) ?? []), l])
  }
  return [...m].sort(([a], [b]) => b.localeCompare(a))
}

/** Guarda a página em que se vai e soma as páginas de hoje, que podem marcar um hábito. Recuar corrige a soma. */
export function marcarPagina(id: string, pagina: number, dia = hoje()): Promise<void> {
  return db.transaction('rw', db.livros, db.diario, async () => {
    const l = await db.livros.get(id)
    if (!l) return
    const nova = Math.max(0, Math.min(l.paginas ?? Infinity, Math.round(pagina)))
    const atual = await db.diario.get(uuidDe(`diario:${dia}|leitura`))
    await guardarDiario(dia, 'leitura', { numero: Math.max(0, (atual?.numero ?? 0) + nova - l.pagina) })
    await alterar('livros', id, { pagina: nova, estado: 'A ler', inicio: l.inicio || dia })
  })
}

/** Acaba o livro hoje: as páginas que faltavam contam como lidas. */
export function terminar(id: string, dia = hoje()): Promise<void> {
  return db.transaction('rw', db.livros, db.diario, async () => {
    const l = await db.livros.get(id)
    if (!l) return
    if (l.paginas) await marcarPagina(id, l.paginas, dia)
    await alterar('livros', id, { estado: 'Lido', fim: dia, inicio: l.inicio || dia })
  })
}
