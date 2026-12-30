/*
 * Lê o último valor da unidade de participação do PPR Save & Grow, classe Prime (CI-PRIME), e deixa-o ao
 * lado da app já construída. A gestora só responde ao browser no site dela, por isso corre na publicação.
 * Uso: node scripts/cotacao-ppr.mjs dist/fundos.json
 */
import { writeFileSync } from 'node:fs'

const URL_PRIME = 'https://5fnadm5o58.execute-api.eu-west-1.amazonaws.com/api/get-excel-data?worksheet=grafico_prime&range=B5:C10000'
const r = await fetch(URL_PRIME, { signal: AbortSignal.timeout(30_000) })
if (!r.ok) throw new Error(`A Casa de Investimentos respondeu ${r.status}`)
// Linhas [data do Excel, valor], por ordem, com linhas vazias no fim.
const ultima = (await r.json()).filter(([d, v]) => typeof d === 'number' && typeof v === 'number' && v > 0).at(-1)
if (!ultima) throw new Error('A folha da Casa de Investimentos veio sem valores')
// O dia 25569 do Excel é 1 de janeiro de 1970.
const dia = new Date((ultima[0] - 25569) * 86_400_000).toISOString().slice(0, 10)
writeFileSync(process.argv[2], JSON.stringify({ 'CI-PRIME': { preco: ultima[1], dia } }))
console.log(`CI-PRIME: ${ultima[1]} € em ${dia}`)
