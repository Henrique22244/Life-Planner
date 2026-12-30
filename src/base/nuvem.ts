import Dexie, { type EntityTable } from 'dexie'
import { useSyncExternalStore } from 'react'
import { cifrar, comprimir, deBase64, decifrar, descomprimir, novaChave, paraBase64, segredos } from './cifra'
import { db, NOMES_TABELAS, type NomeTabela } from './db'
import { consultar, conta, ErroNuvem, escrever, lerDoc, nomeDe, renovar, type Credenciais, type Documento, type Escrita } from './firebase'
import { aplicar, VERSAO_FICHEIRO } from './sync'
import type { Foto, Registo } from './tipos'

/*
 * Conta e sincronização. Cada aparelho guarda tudo e funciona sem internet; a nuvem é só o ponto de
 * encontro. Na Firebase:
 *   utilizadores/{uid}               o cofre: a chave dos dados, fechada com a palavra-passe
 *   utilizadores/{uid}/registos/{…}  um registo por documento, cifrado
 *   utilizadores/{uid}/fotos/{…}     as imagens, cifradas e em partes, porque um documento leva 1 MB
 */

// No localStorage, como o PIN: é deste aparelho e não entra na exportação.
const CHAVE = 'vida.conta'
const REPOR = 'vida.repor'
const COM_IMAGEM: NomeTabela[] = ['fotos', 'sonhos']
const PARTE = 900_000
const LOTE = 200

interface Conta {
  uid: string
  email: string
  /** Sessão que se renova sozinha; vazia quando é preciso voltar a entrar. */
  sessao: string
  /** Chave dos dados, e o cofre a que pertence. Vazia enquanto o cofre não abre. */
  chave: string
  cofre: string
  /** Só enquanto o cofre não abre: o que a palavra-passe atual daria para o fechar de novo. */
  tranca?: string
  /** A palavra-passe foi reposta e este aparelho não conhece a chave: só outro aparelho, ou recomeçar, resolve. */
  fechado?: boolean
  /** Até onde já se recebeu, na hora do servidor, e quantas tabelas a app conhecia. */
  cursor: string
  tabelas: number
  ultima: number
}
interface Estado { conta: Conta | null; ocupado: boolean; erro: string }

/** O que já está na nuvem, igual ao de cá: um registo pela hora da alteração, uma foto pelo número de partes. */
interface Enviado { chave: string; marca: string }
const caderno = new Dexie('vida-nuvem') as Dexie & { enviados: EntityTable<Enviado, 'chave'> }
caderno.version(1).stores({ enviados: 'chave' })

const ler = (): Conta | null => JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
let estado: Estado | null = null
const ouvintes = new Set<() => void>()
const ver = () => (estado ??= { conta: ler(), ocupado: false, erro: '' })
function mudar(m: Partial<Estado>) {
  estado = { ...ver(), ...m, conta: ler() }
  ouvintes.forEach((f) => f())
}
/** Sem conta não grava: uma sincronização a meio não volta a entrar depois de se sair. */
function guardar(m: Partial<Conta>) {
  const c = ler()
  if (c) localStorage.setItem(CHAVE, JSON.stringify({ ...c, ...m }))
  mudar({})
}
export const useConta = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, ver)
export const verErro = () => ver().erro

/* ——— Conta ——— */

let passe: { token: string; ate: number } | null = null
const usar = (c: Credenciais) => { passe = { token: c.idToken, ate: Date.now() + (Number(c.expiresIn) - 60) * 1000 } }

async function token(): Promise<string> {
  if (passe && passe.ate > Date.now()) return passe.token
  const c = ler()
  if (!c?.sessao) throw new Error('Volta a entrar na tua conta para sincronizar.')
  try {
    const novo = await renovar(c.sessao)
    usar(novo)
    guardar({ sessao: novo.refreshToken })
    return novo.idToken
  } catch (e) {
    if (!['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'USER_DISABLED', 'INVALID_REFRESH_TOKEN'].includes((e as ErroNuvem).codigo)) throw e
    guardar({ sessao: '' })
    throw new Error('A sessão terminou. Volta a entrar na tua conta.')
  }
}

const docCofre = (uid: string, cofre: string, fechada: Uint8Array<ArrayBuffer>): Documento =>
  ({ name: nomeDe(`utilizadores/${uid}`), fields: { cofre: { stringValue: cofre }, chave: { bytesValue: paraBase64(fechada) } } })

/** Abre o cofre com a palavra-passe, ou cria-o. Se só a chave guardada neste aparelho servir, volta a fechá-lo com a nova. */
async function abrirCofre() {
  const c = ler()!
  const t = await token()
  const d = await lerDoc(t, `utilizadores/${c.uid}`)
  const la = d && { cofre: d.fields.cofre!.stringValue!, fechada: deBase64(d.fields.chave!.bytesValue!) }
  const aberta = la && (await decifrar(c.tranca!, la.fechada, c.uid))
  if (la && aberta) {
    // Um cofre diferente do que este aparelho conhecia: começa do princípio, a receber e a enviar.
    if (la.cofre !== c.cofre) await caderno.enviados.clear()
    return guardar({ chave: paraBase64(aberta), cofre: la.cofre, tranca: undefined, fechado: false, ...(la.cofre !== c.cofre && { cursor: '', ultima: 0 }) })
  }
  if (la && la.cofre !== c.cofre) return guardar({ chave: '', cofre: '', fechado: true })
  const nova = la ? { chave: c.chave, cofre: c.cofre } : { chave: novaChave(), cofre: crypto.randomUUID() }
  await escrever(t, [{ update: docCofre(c.uid, nova.cofre, await cifrar(c.tranca!, deBase64(nova.chave), c.uid)), currentDocument: { exists: !!la } }])
  if (!la) await caderno.enviados.clear()
  guardar({ ...nova, tranca: undefined, fechado: false, ...(!la && { cursor: '', ultima: 0 }) })
}

async function comecar(email: string, cred: Credenciais, tranca: string) {
  usar(cred)
  const antes = ler()
  const mesma = antes?.uid === cred.localId ? antes : null
  localStorage.setItem(CHAVE, JSON.stringify({
    chave: '', cofre: '', cursor: '', tabelas: NOMES_TABELAS.length, ultima: 0, ...mesma, uid: cred.localId, email, sessao: cred.refreshToken, tranca,
  } satisfies Conta))
  mudar({ erro: '' })
  await voltarATentar()
}

/** Abre o cofre e sincroniza. O login já está feito: o que falhar aqui fica à vista nas Definições. */
export async function voltarATentar() {
  try { await abrirCofre() } catch (e) { return mudar({ erro: (e as Error).message }) }
  if (ler()?.chave) void sincronizar()
}

export async function criarConta(email: string, palavra: string) {
  if (palavra.length < 8) throw new Error('A palavra-passe precisa de pelo menos 8 caracteres.')
  const s = await segredos(email, palavra)
  await comecar(email, await conta('signUp', { email, password: s.entrar, returnSecureToken: true }), s.cofre)
}

export async function entrar(email: string, palavra: string) {
  const s = await segredos(email, palavra)
  const tentar = (password: string) => conta('signInWithPassword', { email, password, returnSecureToken: true })
  let cred: Credenciais
  try {
    cred = await tentar(s.entrar)
  } catch (e) {
    // Mudada pelo email da Firebase, a palavra-passe ficou lá tal como foi escrita: troca-se logo pelo segredo.
    if ((e as ErroNuvem).codigo !== 'INVALID_LOGIN_CREDENTIALS' || localStorage.getItem(REPOR) !== email.toLowerCase()) throw e
    const { idToken } = await tentar(palavra)
    cred = { ...(await conta('update', { idToken, password: s.entrar, returnSecureToken: true })) }
  }
  localStorage.removeItem(REPOR)
  await comecar(email, cred, s.cofre)
}

export async function reporPalavra(email: string) {
  await conta('sendOobCode', { requestType: 'PASSWORD_RESET', email })
  localStorage.setItem(REPOR, email.toLowerCase())
}

/** Sai só neste aparelho. Os dados ficam cá e na nuvem. */
export function sair() {
  localStorage.removeItem(CHAVE)
  passe = null
  mudar({ erro: '' })
}

async function esvaziar(uid: string) {
  for (const colecao of ['registos', 'fotos']) {
    for (;;) {
      const r = await consultar(await token(), `utilizadores/${uid}`, { select: { fields: [{ fieldPath: '__name__' }] }, from: [{ collectionId: colecao }], limit: 300 })
      const nomes = r.flatMap((x) => (x.document ? [x.document.name] : []))
      if (!nomes.length) break
      await escrever(await token(), nomes.map((n) => ({ delete: n })))
    }
  }
  await escrever(await token(), [{ delete: nomeDe(`utilizadores/${uid}`) }])
}

/** Depois de repor a palavra-passe sem nenhum aparelho com a chave: troca o que está na nuvem pelo que há aqui. */
export async function recomecar() {
  await esvaziar(ler()!.uid)
  await voltarATentar()
}

/** Apaga a conta e tudo o que está na nuvem. Os dados deste aparelho ficam. */
export async function apagarConta(palavra: string) {
  const c = ler()!
  const s = await segredos(c.email, palavra)
  // Confirma a palavra-passe; a Firebase também exige um login recente para apagar.
  const cred = await conta('signInWithPassword', { email: c.email, password: s.entrar, returnSecureToken: true })
  await aCorrer
  usar(cred)
  await esvaziar(c.uid)
  await conta('delete', { idToken: cred.idToken })
  sair()
}

/* ——— Sincronização ——— */

/** O registo sem imagem e com os campos sempre pela mesma ordem, para se poder comparar. */
const texto = (t: NomeTabela, r: Registo) =>
  JSON.stringify(Object.fromEntries(Object.entries(COM_IMAGEM.includes(t) ? { ...r, imagem: '' } : r).sort(([a], [b]) => (a < b ? -1 : 1))))

async function receber(c: Conta) {
  let cursor = c.cursor
  let depois: object[] | null = c.cursor ? [{ timestampValue: c.cursor }] : null
  for (;;) {
    const linhas = await consultar(await token(), `utilizadores/${c.uid}`, {
      from: [{ collectionId: 'registos' }], limit: 500,
      orderBy: [{ field: { fieldPath: 'recebido' } }, { field: { fieldPath: '__name__' } }],
      ...(depois && { startAt: { values: depois, before: false } }),
    })
    const docs = linhas.flatMap((l) => (l.document ? [l.document] : []))
    const chegam: [NomeTabela, Registo][] = []
    for (const d of docs) {
      const id = d.name.split('/').at(-1)!
      const claro = await decifrar(c.chave, deBase64(d.fields.dados!.bytesValue!), id)
      const tabela = id.slice(0, id.indexOf('-')) as NomeTabela
      // Sem a chave certa (um cofre antigo) não se lê: quem o escreveu volta a enviá-lo.
      if (claro && NOMES_TABELAS.includes(tabela)) chegam.push([tabela, JSON.parse(new TextDecoder().decode(claro))])
    }
    await juntar(chegam)
    const fim = docs.at(-1)
    if (fim) {
      const hora = fim.fields.recebido!.timestampValue!
      // Uma escrita pode ficar visível um instante depois de outra mais recente: os últimos 10 s voltam a ler-se.
      const seguro = new Date(Date.parse(linhas[0]!.readTime) - 10_000).toISOString()
      cursor = Date.parse(hora) < Date.parse(seguro) ? hora : seguro
      depois = [{ timestampValue: hora }, { referenceValue: fim.name }]
    }
    // Só no fim: a meio de uma página pode haver outros registos com a mesma hora.
    if (docs.length < 500) return guardar({ cursor })
  }
}

/** Junta com a regra da importação: ganha a alteração mais recente. O que cá ganhar volta a ser enviado. */
async function juntar(chegam: [NomeTabela, Registo][]) {
  if (!chegam.length) return
  const tabelas: Partial<Record<NomeTabela, Registo[]>> = {}
  for (const [t, r] of chegam) (tabelas[t] ??= []).push(r)
  const originais = chegam.map(([t, r]) => texto(t, r))
  for (const t of COM_IMAGEM) {
    const fotos = (tabelas[t] ?? []) as Foto[]
    const daqui = (await db.table(t).bulkGet(fotos.map((f) => f.id))) as (Foto | undefined)[]
    // As imagens viajam à parte: não se perde a que já cá está.
    fotos.forEach((f, i) => { if (!f.deletedAt) f.imagem = daqui[i]?.imagem ?? '' })
  }
  await aplicar({ app: 'vida', versao: VERSAO_FICHEIRO, exportadoEm: '', comFotos: false, tabelas })
  const [iguais, porEnviar]: [Enviado[], string[]] = [[], []]
  for (const [i, [t, r]] of chegam.entries()) {
    const chave = `${t}-${r.id}`
    if (texto(t, await db.table(t).get(r.id)) === originais[i]) iguais.push({ chave, marca: r.updatedAt })
    else porEnviar.push(chave)
  }
  await caderno.enviados.bulkPut(iguais)
  await caderno.enviados.bulkDelete(porEnviar)
}

const pasta = (c: Conta, colecao: 'registos' | 'fotos', id: string) => `utilizadores/${c.uid}/${colecao}/${id}`

async function enviar(c: Conta) {
  const enviados = new Map((await caderno.enviados.toArray()).map((e) => [e.chave, e.marca]))
  const fotos: { tabela: NomeTabela; id: string; chave: string; tem: boolean; apagada: boolean }[] = []
  const porEnviar: { chave: string; marca: string; texto: string }[] = []
  // Não se escolhe pela data: há registos criados de propósito com uma data antiga.
  for (const t of NOMES_TABELAS) {
    for (const r of (await db.table(t).toArray()) as Registo[]) {
      const chave = `${t}-${r.id}`
      if (enviados.get(chave) !== r.updatedAt) porEnviar.push({ chave, marca: r.updatedAt, texto: texto(t, r) })
      if (COM_IMAGEM.includes(t)) fotos.push({ tabela: t, id: r.id, chave, tem: !!(r as Foto).imagem, apagada: !!r.deletedAt })
    }
  }
  for (let i = 0; i < porEnviar.length; i += LOTE) {
    const lote = porEnviar.slice(i, i + LOTE)
    const escritas: Escrita[] = await Promise.all(lote.map(async (r) => ({
      update: { name: nomeDe(pasta(c, 'registos', r.chave)), fields: { updatedAt: { stringValue: r.marca }, dados: { bytesValue: paraBase64(await cifrar(c.chave, r.texto, r.chave)) } } },
      updateTransforms: [{ fieldPath: 'recebido', setToServerValue: 'REQUEST_TIME' }],
    })))
    await escrever(await token(), escritas)
    await caderno.enviados.bulkPut(lote.map(({ chave, marca }) => ({ chave, marca })))
  }
  for (const f of fotos) {
    const chave = `foto:${f.chave}`
    const partes = Number(enviados.get(chave) ?? 0)
    if (f.apagada) {
      if (!partes) continue
      await escrever(await token(), Array.from({ length: partes }, (_, n) => ({ delete: nomeDe(pasta(c, 'fotos', `${f.chave}.${n}`)) })))
      await caderno.enviados.delete(chave)
    } else if (f.tem && !partes) await caderno.enviados.put({ chave, marca: String(await enviarFoto(c, f.tabela, f.id)) })
    else if (!f.tem) {
      const n = await receberFoto(c, f.tabela, f.id)
      if (n) await caderno.enviados.put({ chave, marca: String(n) })
    }
  }
}

async function enviarFoto(c: Conta, tabela: NomeTabela, id: string): Promise<number> {
  const nome = `${tabela}-${id}`
  const la = await lerDoc(await token(), pasta(c, 'fotos', `${nome}.0`), 'partes')
  if (la) return Number(la.fields.partes!.integerValue)
  const dados = await cifrar(c.chave, await comprimir(((await db.table(tabela).get(id)) as Foto).imagem), nome)
  const partes = Math.ceil(dados.length / PARTE)
  // A primeira parte vai no fim: só existe quando a foto está completa.
  for (let n = partes - 1; n >= 0; n--) {
    await escrever(await token(), [{ update: { name: nomeDe(pasta(c, 'fotos', `${nome}.${n}`)), fields: { partes: { integerValue: String(partes) }, dados: { bytesValue: paraBase64(dados.slice(n * PARTE, (n + 1) * PARTE)) } } } }])
  }
  return partes
}

/** Devolve em quantas partes estava, ou 0 se ainda não chegou à nuvem. */
async function receberFoto(c: Conta, tabela: NomeTabela, id: string): Promise<number> {
  const nome = `${tabela}-${id}`
  const partes: Uint8Array<ArrayBuffer>[] = []
  let total = 1
  for (let n = 0; n < total; n++) {
    const d = await lerDoc(await token(), pasta(c, 'fotos', `${nome}.${n}`))
    if (!d) return 0
    total = Number(d.fields.partes!.integerValue)
    partes.push(deBase64(d.fields.dados!.bytesValue!))
  }
  const claro = await decifrar(c.chave, new Uint8Array(await new Blob(partes).arrayBuffer()), nome)
  if (!claro) return 0
  const imagem = await descomprimir(claro)
  await db.table(tabela).where('id').equals(id).filter((r) => !r.deletedAt && !r.imagem).modify({ imagem })
  return total
}

async function trocar() {
  if (!ler()?.chave) throw new Error('Volta a entrar na tua conta para sincronizar.')
  // Uma versão da app com tabelas novas volta a ler tudo: as antigas passaram por esses registos sem os guardar.
  if (ler()!.tabelas !== NOMES_TABELAS.length) guardar({ cursor: '', tabelas: NOMES_TABELAS.length })
  const c = ler()!
  // Noutro aparelho a conta foi apagada ou recomeçada com outra chave: não se mistura com a antiga.
  const la = await lerDoc(await token(), `utilizadores/${c.uid}`, 'cofre')
  if (la?.fields.cofre!.stringValue !== c.cofre) {
    guardar({ sessao: '' })
    throw new Error('A conta foi mudada noutro aparelho. Volta a entrar.')
  }
  await receber(ler()!)
  await enviar(ler()!)
}

let aCorrer: Promise<void> | null = null
/** Acaba quando acabar a sincronização que estiver a decorrer. */
export const emCurso = () => aCorrer ?? Promise.resolve()
/** Recebe, junta e envia. Nunca falha para fora: o erro fica à vista nas Definições. */
export function sincronizar(): Promise<void> {
  return (aCorrer ??= (async () => {
    mudar({ ocupado: true, erro: '' })
    let erro = ''
    try {
      // Se o outro aparelho enviou entretanto algo mais recente, a nuvem recusa o nosso: recebe-se e repete-se.
      await trocar().catch((e) => { if ((e as ErroNuvem).codigo === 'PERMISSION_DENIED') return trocar(); throw e })
      guardar({ ultima: Date.now() })
    } catch (e) {
      erro = (e as Error).message
    }
    aCorrer = null
    mudar({ ocupado: false, erro })
  })())
}

/** Sincroniza ao abrir, ao entrar ou sair da app, quando volta a internet e pouco depois de cada alteração. */
export function manterSincronizado(): () => void {
  let espera = 0
  const ja = () => { const c = ler(); if (c?.sessao && c.chave && navigator.onLine) void (aCorrer ?? Promise.resolve()).then(sincronizar) }
  const depois = (partes: object) => {
    if (!Object.keys(partes).some((p) => p.startsWith(`idb://${db.name}/`))) return
    clearTimeout(espera)
    espera = window.setTimeout(ja, 3000)
  }
  ja()
  Dexie.on('storagemutated', depois)
  document.addEventListener('visibilitychange', ja)
  window.addEventListener('focus', ja)
  window.addEventListener('online', ja)
  return () => {
    clearTimeout(espera)
    Dexie.on.storagemutated.unsubscribe(depois)
    document.removeEventListener('visibilitychange', ja)
    window.removeEventListener('focus', ja)
    window.removeEventListener('online', ja)
  }
}
