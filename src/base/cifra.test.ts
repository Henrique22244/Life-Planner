import { expect, test } from 'vitest'
import { cifrar, comprimir, decifrar, descomprimir, novaChave, segredos } from './cifra'

const ler = (b: Uint8Array | null) => b && new TextDecoder().decode(b)

test('cifra e decifra; outra chave, outro lugar ou um byte mexido não abrem', async () => {
  const chave = novaChave()
  const c = await cifrar(chave, 'renda 500 €', 'tarefas-1')
  expect(ler(await decifrar(chave, c, 'tarefas-1'))).toBe('renda 500 €')
  expect(await decifrar(novaChave(), c, 'tarefas-1')).toBeNull()
  expect(await decifrar(chave, c, 'tarefas-2')).toBeNull()
  c[20]! ^= 1
  expect(await decifrar(chave, c, 'tarefas-1')).toBeNull()
})

test('o que vai para a Firebase não é a palavra-passe nem abre o cofre', async () => {
  const a = await segredos('Eu@Exemplo.pt ', 'palavra longa')
  expect(await segredos('eu@exemplo.pt', 'palavra longa')).toEqual(a)
  expect(a.entrar).not.toBe(a.cofre)
  expect((await segredos('outro@exemplo.pt', 'palavra longa')).entrar).not.toBe(a.entrar)
})

test('comprime e volta ao mesmo', async () => {
  const t = 'data:image/jpeg;base64,' + 'ação'.repeat(5000)
  expect(await descomprimir(await comprimir(t))).toBe(t)
})
