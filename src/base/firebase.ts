/*
 * As poucas chamadas que a app faz à Firebase (contas e Firestore), pela API REST: evita a biblioteca
 * inteira. O projeto e a chave são públicos por natureza; quem protege os dados são o firestore.rules e a cifra.
 */
const PROJETO = { id: 'life-planner-1064f9', chave: 'AIzaSyCo5Ptv42c4RRh1eD8YBnkQnswet8FcIX4' }

// O simulador só se usa em desenvolvimento, com VITE_SIMULADOR=1.
const SIMULADOR = import.meta.env.VITE_SIMULADOR === '1'
const projeto = SIMULADOR ? { id: 'demo-life-planner', chave: 'demo' } : PROJETO
const contas = SIMULADOR ? 'http://127.0.0.1:9099/' : 'https://'
const BASE = `projects/${projeto.id}/databases/(default)/documents`
const DOCS = `${SIMULADOR ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com'}/v1/${BASE}`

export class ErroNuvem extends Error {
  constructor(public codigo: string, mensagem: string) { super(mensagem) }
}
const FRASES: Record<string, string> = {
  EMAIL_EXISTS: 'Já existe uma conta com este email. Escolhe «Entrar».',
  INVALID_EMAIL: 'Este email não é válido.',
  INVALID_LOGIN_CREDENTIALS: 'O email ou a palavra-passe não estão certos.',
  USER_DISABLED: 'Esta conta está desativada.',
  ADMIN_ONLY_OPERATION: 'A criação de contas novas está fechada.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Demasiadas tentativas. Espera uns minutos.',
  PERMISSION_DENIED: 'A Firebase recusou o acesso aos dados.',
  NOT_FOUND: 'A base de dados ainda não foi criada na Firebase.',
  RESOURCE_EXHAUSTED: 'Chegaste ao limite gratuito de hoje. O resto sincroniza amanhã.',
}

async function pedir(url: string, init: RequestInit) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) }).catch(() => { throw new ErroNuvem('SEM_REDE', 'Sem ligação. Sincroniza quando houver internet.') })
  const j = await r.json().catch(() => null)
  if (r.ok) return j
  // As contas respondem «CODIGO : detalhe»; o Firestore traz o código em `status` e, nas consultas, dentro de uma lista.
  const e = (Array.isArray(j) ? j[0] : j)?.error
  let codigo = String(e?.status && FRASES[e.status] ? e.status : e?.message ?? r.status).split(' ')[0]!
  // Projetos sem proteção contra enumeração dizem qual dos dois falhou; aqui não se distingue.
  if (r.status === 404) codigo = 'NOT_FOUND'
  if (codigo === 'EMAIL_NOT_FOUND' || codigo === 'INVALID_PASSWORD') codigo = 'INVALID_LOGIN_CREDENTIALS'
  throw new ErroNuvem(codigo, FRASES[codigo] ?? `A Firebase respondeu com um erro (${codigo}).`)
}

export interface Credenciais { idToken: string; refreshToken: string; expiresIn: string; localId: string }
export const conta = (acao: 'signUp' | 'signInWithPassword' | 'sendOobCode' | 'update' | 'delete', corpo: object): Promise<Credenciais> =>
  pedir(`${contas}identitytoolkit.googleapis.com/v1/accounts:${acao}?key=${projeto.chave}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'pt' }, body: JSON.stringify(corpo) })
export async function renovar(refreshToken: string): Promise<Credenciais> {
  const j = await pedir(`${contas}securetoken.googleapis.com/v1/token?key=${projeto.chave}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }) })
  return { idToken: j.id_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, localId: j.user_id }
}

export interface Valor { stringValue?: string; bytesValue?: string; integerValue?: string; timestampValue?: string }
export interface Documento { name: string; fields: Record<string, Valor> }
export type Escrita = { update: Documento; updateTransforms?: object[]; currentDocument?: { exists: boolean } } | { delete: string }

/** O nome completo de um documento, como a Firebase o pede dentro de uma escrita. */
export const nomeDe = (caminho: string) => `${BASE}/${caminho}`
const com = (token: string, corpo?: object): RequestInit => ({ method: corpo ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, ...(corpo && { 'Content-Type': 'application/json' }) }, body: corpo && JSON.stringify(corpo) })

export const lerDoc = (token: string, caminho: string, campos = ''): Promise<Documento | null> =>
  pedir(`${DOCS}/${caminho}${campos && `?mask.fieldPaths=${campos}`}`, com(token)).catch((e: ErroNuvem) => {
    if (e.codigo === 'NOT_FOUND') return null
    throw e
  })
/** Tudo ou nada: se uma escrita for recusada, nenhuma fica. */
export const escrever = (token: string, writes: Escrita[]) => pedir(`${DOCS}:commit`, com(token, { writes }))
export const consultar = (token: string, pai: string, structuredQuery: object): Promise<{ document?: Documento; readTime: string }[]> =>
  pedir(`${DOCS}/${pai}:runQuery`, com(token, { structuredQuery }))
