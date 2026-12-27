/**
 * UUID calculado a partir de um texto. Usa-se em registos únicos por chave (um dia,
 * um mês, um movimento importado): os dois aparelhos chegam ao mesmo id e o registo
 * junta-se em vez de se duplicar.
 */
export function uuidDe(texto: string): string {
  const bytes = new Uint8Array(16)
  const vista = new DataView(bytes.buffer)
  for (let parte = 0; parte < 4; parte++) {
    let h = 0x811c9dc5 ^ (parte * 0x9e3779b1)
    for (let i = 0; i < texto.length; i++) {
      h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193)
      h ^= h >>> 15
    }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    vista.setUint32(parte * 4, (h ^ (h >>> 16)) >>> 0)
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x80
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
