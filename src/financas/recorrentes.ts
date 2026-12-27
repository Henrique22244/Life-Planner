import { diasDoMes, hoje, somarDias } from '../base/datas'
import { db } from '../base/db'
import { uuidDe } from '../base/uuid'

/** Um dia por mês, de `desde` até `ate`; num mês curto, o último dia. */
export function datasEmFalta(desde: string, ate: string): string[] {
  const dia = Number(desde.slice(8))
  const datas: string[] = []
  for (let mes = desde.slice(0, 7); mes <= ate.slice(0, 7);) {
    const dias = diasDoMes(mes)
    const d = dias[Math.min(dia, dias.length) - 1]!
    if (d >= desde && d <= ate) datas.push(d)
    mes = somarDias(dias.at(-1)!, 1).slice(0, 7)
  }
  return datas
}

/**
 * Cria os movimentos que se repetem e ainda faltam. O id depende da regra e do mês, e um
 * movimento que já exista (mesmo apagado) não se volta a criar. A hora de alteração é a do
 * próprio dia, para qualquer alteração feita à mão ganhar na sincronização.
 */
export function lancarFixas(ate = hoje()) {
  return db.transaction('rw', db.fixas, db.movimentos, async () => {
    for (const f of await db.fixas.toArray()) {
      if (f.deletedAt || !f.desde) continue
      for (const data of datasEmFalta(f.desde, ate)) {
        const id = uuidDe(`movimentos:fixa:${f.id}:${data.slice(0, 7)}`)
        if (await db.movimentos.get(id)) continue
        await db.movimentos.add({
          id, updatedAt: `${data}T00:00:00.000Z`, deletedAt: null, tipo: f.tipo, natureza: f.tipo === 'despesa' ? 'fixa' : '',
          categoria: f.categoria, descricao: f.descricao, origem: '', valor: f.valor, data, viagemId: '',
        })
      }
    }
  })
}
