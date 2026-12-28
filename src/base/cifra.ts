/*
 * Cifra dos dados que saem do aparelho. Da palavra-passe nascem dois segredos que não revelam um ao outro:
 * o que se envia à Firebase para entrar e o que abre o cofre com a chave dos dados. A Firebase nunca
 * recebe a palavra-passe, por isso não consegue ler o que guarda.
 */
type Bytes = Uint8Array<ArrayBuffer>
const VOLTAS = 600_000
const texto = new TextEncoder()

export const paraBase64 = (b: Bytes) => {
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s)
}
export const deBase64 = (s: string): Bytes => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const novaChave = () => paraBase64(crypto.getRandomValues(new Uint8Array(32)))

/** O segredo do login e a chave do cofre, a partir da palavra-passe. */
export async function segredos(email: string, palavra: string): Promise<{ entrar: string; cofre: string }> {
  const sal = texto.encode(`life-planner|${email.trim().toLowerCase()}`)
  const crua = await crypto.subtle.importKey('raw', texto.encode(palavra), 'PBKDF2', false, ['deriveBits'])
  const base = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: VOLTAS }, crua, 256)
  const mestra = await crypto.subtle.importKey('raw', base, 'HKDF', false, ['deriveBits'])
  const tirar = async (para: string) =>
    paraBase64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: texto.encode(para) }, mestra, 256)))
  return { entrar: await tirar('entrar'), cofre: await tirar('cofre') }
}

const aes = (chave: string, uso: KeyUsage) => crypto.subtle.importKey('raw', deBase64(chave), 'AES-GCM', false, [uso])

/** `lugar` prende o conteúdo ao registo: trocado de sítio na nuvem, já não abre. */
export async function cifrar(chave: string, dados: Bytes | string, lugar: string): Promise<Bytes> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: texto.encode(lugar) }, await aes(chave, 'encrypt'), typeof dados === 'string' ? texto.encode(dados) : dados)
  const junto = new Uint8Array(12 + c.byteLength)
  junto.set(iv)
  junto.set(new Uint8Array(c), 12)
  return junto
}
/** Devolve null se a chave não for a certa ou o conteúdo tiver sido mexido. */
export async function decifrar(chave: string, dados: Bytes, lugar: string): Promise<Bytes | null> {
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dados.slice(0, 12), additionalData: texto.encode(lugar) }, await aes(chave, 'decrypt'), dados.slice(12)))
  } catch {
    return null
  }
}

const passar = async (b: Bytes, por: CompressionStream | DecompressionStream): Promise<Bytes> => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(por)).arrayBuffer())
export const comprimir = (t: string) => passar(texto.encode(t), new CompressionStream('gzip'))
export const descomprimir = async (b: Bytes) => new TextDecoder().decode(await passar(b, new DecompressionStream('gzip')))
