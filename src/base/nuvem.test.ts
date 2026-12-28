import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { beforeEach, describe, expect, test, vi } from 'vitest'

/*
 * Corre contra os simuladores oficiais da Firebase, com o firestore.rules verdadeiro:
 *   npx firebase-tools emulators:start --only auth,firestore --project demo-life-planner
 * Sem eles a correr, estes testes são saltados.
 */
const DOCS = 'http://127.0.0.1:8080/v1/projects/demo-life-planner/databases/(default)/documents'
const ha = await fetch('http://127.0.0.1:9099').then((r) => r.ok, () => false)

type Aparelho = Awaited<ReturnType<typeof aparelho>>
async function aparelho() {
  const guardado = new Map<string, string>()
  const local = {
    getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v),
    removeItem: (k: string) => void guardado.delete(k), clear: () => guardado.clear(),
  }
  vi.resetModules()
  vi.stubGlobal('localStorage', local)
  Dexie.dependencies = { indexedDB: new IDBFactory(), IDBKeyRange }
  const [n, b] = [await import('./nuvem'), await import('./db')]
  const conta = () => JSON.parse(guardado.get('vida.conta') ?? 'null')
  /** Passa a ser este o aparelho em uso, sincroniza e devolve o erro, se houver. */
  const ligar = () => vi.stubGlobal('localStorage', local)
  const sync = async () => {
    ligar()
    let erro = ''
    await n.sincronizar()
    erro = n.verErro()
    return erro
  }
  return { ...n, ...b, conta, ligar, sync }
}
const tarefa = (titulo: string) => ({ titulo, prazo: '', prioridade: 'Alta', categoria: '', estado: 'Por fazer', notas: '' }) as never
const titulos = async (a: Aparelho) => (await a.vivos('tarefas')).map((t) => t.titulo).sort()
let email = ''
const PALAVRA = 'uma palavra-passe'
async function dois() {
  const pc = await aparelho()
  await pc.criarConta(email, PALAVRA)
  await pc.sync()
  const iphone = await aparelho()
  await iphone.entrar(email, PALAVRA)
  await iphone.sync()
  return { pc, iphone }
}
const deDono = (caminho: string, init: RequestInit = {}) => fetch(`${DOCS}/${caminho}`, { ...init, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' } }).then((r) => r.json())
async function token(e: string) {
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: 'abcdefgh', returnSecureToken: true }) })
  return await r.json() as { idToken: string; localId: string }
}

describe.skipIf(!ha)('conta e sincronização', { timeout: 20_000 }, () => {
  beforeEach(() => { vi.stubEnv('VITE_SIMULADOR', '1'); email = `${crypto.randomUUID()}@exemplo.pt` })

  test('o que se cria, muda e apaga num aparelho chega ao outro', async () => {
    const { pc, iphone } = await dois()
    pc.ligar()
    const id = await pc.criar('tarefas', tarefa('Pagar a renda'))
    await pc.criar('tarefas', tarefa('Outra'))
    expect(await pc.sync()).toBe('')
    expect(await iphone.sync()).toBe('')
    expect(await titulos(iphone)).toEqual(['Outra', 'Pagar a renda'])
    await iphone.alterar('tarefas', id, { titulo: 'Renda paga' } as never)
    await iphone.sync()
    await pc.sync()
    expect(await titulos(pc)).toEqual(['Outra', 'Renda paga'])
    await pc.apagar('tarefas', id)
    await pc.sync()
    await iphone.sync()
    expect(await titulos(iphone)).toEqual(['Outra'])
  })

  test('com alterações nos dois lados sem internet, ganha a mais recente', async () => {
    const { pc, iphone } = await dois()
    pc.ligar()
    const id = await pc.criar('tarefas', tarefa('original'))
    await pc.sync()
    await iphone.sync()
    await pc.alterar('tarefas', id, { titulo: 'primeiro no pc' } as never)
    await new Promise((r) => setTimeout(r, 5))
    await iphone.alterar('tarefas', id, { titulo: 'depois no iphone' } as never)
    await iphone.sync()
    expect(await pc.sync()).toBe('')
    await iphone.sync()
    expect(await titulos(pc)).toEqual(['depois no iphone'])
    expect(await titulos(iphone)).toEqual(['depois no iphone'])
  })

  test('mais de uma página de registos chega completa', async () => {
    const pc = await aparelho()
    const agora = new Date().toISOString()
    await pc.db.table('tarefas').bulkAdd(Array.from({ length: 1101 }, (_, i) => ({ ...(tarefa(`t${i}`) as object), id: crypto.randomUUID(), updatedAt: agora, deletedAt: null })))
    await pc.criarConta(email, PALAVRA)
    expect(await pc.sync()).toBe('')
    const iphone = await aparelho()
    await iphone.entrar(email, PALAVRA)
    expect(await iphone.sync()).toBe('')
    expect((await titulos(iphone)).length).toBe(1101)
  })

  test('uma foto maior do que um documento chega igual e apaga-se da nuvem', async () => {
    const { pc, iphone } = await dois()
    pc.ligar()
    const imagem = 'data:image/jpeg;base64,' + Array.from({ length: 40 }, () => Buffer.from(crypto.getRandomValues(new Uint8Array(60_000))).toString('base64')).join('')
    const id = await pc.criar('fotos', { viagemId: 'x', legenda: 'mar', imagem } as never)
    expect(await pc.sync()).toBe('')
    expect(await iphone.sync()).toBe('')
    expect((await iphone.vivos('fotos'))[0]!.imagem === imagem).toBe(true)
    const uid = pc.conta().uid
    expect((await deDono(`utilizadores/${uid}/fotos`)).documents.length).toBeGreaterThan(1)
    await iphone.alterar('fotos', id, { legenda: 'praia' } as never)
    await iphone.sync()
    await pc.sync()
    expect((await pc.vivos('fotos'))[0]).toMatchObject({ legenda: 'praia', imagem })
    await pc.apagar('fotos', id)
    await pc.sync()
    expect((await deDono(`utilizadores/${uid}/fotos`)).documents).toBeUndefined()
    await iphone.sync()
    expect(await iphone.vivos('fotos')).toEqual([])
  })

  test('na nuvem não há nada legível', async () => {
    const { pc } = await dois()
    pc.ligar()
    await pc.criar('tarefas', tarefa('Segredo-bem-visivel'))
    await pc.sync()
    const r = await deDono(`utilizadores/${pc.conta().uid}/registos`)
    const claro = JSON.stringify(r) + r.documents.map((d: { fields: { dados: { bytesValue: string } } }) => Buffer.from(d.fields.dados.bytesValue, 'base64').toString('latin1')).join('')
    expect(claro).not.toContain('Segredo')
    expect(JSON.stringify(await deDono(`utilizadores/${pc.conta().uid}`))).not.toContain(pc.conta().chave)
  })

  test('sem alterações não envia nada', async () => {
    const { pc } = await dois()
    pc.ligar()
    await pc.criar('tarefas', tarefa('a'))
    await pc.sync()
    await pc.sync()
    const pedidos: string[] = []
    const real = fetch
    vi.stubGlobal('fetch', (u: string, i: RequestInit) => { pedidos.push(u); return real(u, i) })
    await pc.sync()
    vi.stubGlobal('fetch', real)
    expect(pedidos.length).toBe(2)
    expect(pedidos.some((p) => p.includes('commit'))).toBe(false)
  })

  test('palavra-passe errada, curta e email repetido dão erros claros', async () => {
    const pc = await aparelho()
    await expect(pc.criarConta(email, 'curta')).rejects.toThrow('8 caracteres')
    await pc.criarConta(email, PALAVRA)
    await pc.sync()
    const outro = await aparelho()
    await expect(outro.criarConta(email, PALAVRA)).rejects.toThrow('Já existe')
    await expect(outro.entrar(email, 'errada errada')).rejects.toThrow('não estão certos')
    expect(outro.conta()).toBeNull()
  })

  test('palavra-passe reposta por email: o aparelho antigo reabre o cofre e o outro volta a entrar', async () => {
    const { pc, iphone } = await dois()
    pc.ligar()
    await pc.criar('tarefas', tarefa('fica'))
    await pc.sync()
    await iphone.reporPalavra(email)
    const { oobCodes } = await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-life-planner/oobCodes')).json()
    const codigo = oobCodes.find((c: { email: string }) => c.email === email).oobCode
    await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oobCode: codigo, newPassword: 'a palavra nova' }) })
    // Um aparelho novo, sem a chave, não consegue abrir.
    const novo = await aparelho()
    await novo.reporPalavra(email)
    await novo.entrar(email, 'a palavra nova')
    expect(novo.conta()).toMatchObject({ chave: '', fechado: true })
    // O que já sincronizava volta a fechar o cofre com a nova.
    pc.ligar()
    await pc.entrar(email, 'a palavra nova')
    expect(await pc.sync()).toBe('')
    novo.ligar()
    await novo.voltarATentar()
    expect(await novo.sync()).toBe('')
    expect(await titulos(novo)).toEqual(['fica'])
  })

  test('recomeçar troca a nuvem pelo que há no aparelho; o outro não mistura', async () => {
    const { pc, iphone } = await dois()
    iphone.ligar()
    await iphone.criar('tarefas', tarefa('do iphone'))
    await iphone.sync()
    await pc.sync()
    pc.ligar()
    const s = pc.conta()
    localStorage.setItem('vida.conta', JSON.stringify({ ...s, chave: '', cofre: '', fechado: true, tranca: Buffer.alloc(32, 7).toString('base64') }))
    await pc.recomecar()
    expect(await pc.sync()).toBe('')
    expect(pc.conta().cofre).not.toBe(s.cofre)
    expect(await iphone.sync()).toContain('noutro aparelho')
    expect(iphone.conta().sessao).toBe('')
  })

  test('apagar a conta limpa a nuvem e deixa os dados do aparelho', async () => {
    const { pc } = await dois()
    pc.ligar()
    await pc.criar('tarefas', tarefa('minha'))
    await pc.sync()
    const { uid } = pc.conta()
    await expect(pc.apagarConta('errada errada')).rejects.toThrow('não estão certos')
    await pc.apagarConta(PALAVRA)
    expect(pc.conta()).toBeNull()
    expect((await deDono(`utilizadores/${uid}/registos`)).documents).toBeUndefined()
    expect((await deDono(`utilizadores/${uid}`)).error.code).toBe(404)
    expect(await titulos(pc)).toEqual(['minha'])
    await expect(pc.entrar(email, PALAVRA)).rejects.toThrow('não estão certos')
  })
})

describe.skipIf(!ha)('firestore.rules', { timeout: 20_000 }, () => {
  const b = (t: string) => ({ bytesValue: Buffer.from(t).toString('base64') })
  async function gravar(tk: string | null, caminho: string, fields: object, hora = true) {
    const r = await fetch(`${DOCS}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk && { Authorization: `Bearer ${tk}` }) }, body: JSON.stringify({ writes: [{ update: { name: `projects/demo-life-planner/databases/(default)/documents/${caminho}`, fields }, ...(hora && { updateTransforms: [{ fieldPath: 'recebido', setToServerValue: 'REQUEST_TIME' }] }) }] }) })
    return r.status
  }
  const ler = async (tk: string | null, caminho: string) => (await fetch(`${DOCS}/${caminho}`, { headers: tk ? { Authorization: `Bearer ${tk}` } : {} })).status
  const reg = (h: string) => ({ updatedAt: { stringValue: h }, dados: b('x') })

  test('só o dono lê e escreve, e só no formato certo', async () => {
    const eu = await token(`${crypto.randomUUID()}@a.pt`)
    const outro = await token(`${crypto.randomUUID()}@a.pt`)
    const p = `utilizadores/${eu.localId}`
    expect(await gravar(eu.idToken, `${p}/registos/a`, reg('2026-01-02'))).toBe(200)
    expect(await gravar(eu.idToken, `${p}/registos/a`, reg('2026-01-01'))).toBe(403)
    expect(await gravar(eu.idToken, `${p}/registos/a`, reg('2026-01-03'))).toBe(200)
    expect(await gravar(eu.idToken, `${p}/registos/b`, { ...reg('1'), recebido: { timestampValue: '2020-01-01T00:00:00Z' } }, false)).toBe(403)
    expect(await gravar(eu.idToken, `${p}/registos/b`, { ...reg('1'), mais: b('x') })).toBe(403)
    expect(await gravar(eu.idToken, p, { cofre: { stringValue: crypto.randomUUID() }, chave: b('x') }, false)).toBe(200)
    expect(await gravar(eu.idToken, `${p}/fotos/a.0`, { partes: { integerValue: '1' }, dados: b('x') }, false)).toBe(200)
    expect(await gravar(eu.idToken, 'outra/coisa', { a: b('x') }, false)).toBe(403)
    for (const tk of [outro.idToken, null]) {
      expect(await gravar(tk, `${p}/registos/a`, reg('2027-01-01'))).toBe(403)
      expect(await gravar(tk, p, { cofre: { stringValue: crypto.randomUUID() }, chave: b('x') }, false)).toBe(403)
      for (const c of [p, `${p}/registos`, `${p}/registos/a`, `${p}/fotos/a.0`, 'utilizadores']) expect(await ler(tk, c)).toBe(403)
    }
    expect(await ler(eu.idToken, `${p}/registos/a`)).toBe(200)
    expect(await ler(eu.idToken, 'utilizadores')).toBe(403)
  })
})
