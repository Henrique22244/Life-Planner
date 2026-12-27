// O PIN é de cada aparelho: fica no localStorage e não entra na exportação.
const CHAVE = 'vida.pin'
const VOLTAS = 200_000

const paraHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
const deHex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)))

async function resumo(pin: string, sal: Uint8Array<ArrayBuffer>): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: VOLTAS }, chave, 256)
  return paraHex(new Uint8Array(bits))
}

export const temPin = () => localStorage.getItem(CHAVE) !== null

export async function guardarPin(pin: string): Promise<void> {
  const sal = crypto.getRandomValues(new Uint8Array(16))
  localStorage.setItem(CHAVE, `${paraHex(sal)}:${await resumo(pin, sal)}`)
}

export async function pinCerto(pin: string): Promise<boolean> {
  const [sal, esperado] = localStorage.getItem(CHAVE)!.split(':')
  return (await resumo(pin, deHex(sal!))) === esperado
}
