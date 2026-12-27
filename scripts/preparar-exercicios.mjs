// Gera public/exercicios/*.webp e src/saude/execucao.json a partir de scripts/execucao.txt.
// Uso: node scripts/preparar-exercicios.mjs <pasta com as imagens <id>~0.jpg e <id>~1.jpg>
// Imagens: free-exercise-db (github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const origem = process.argv[2]
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Aqui a primeira imagem é a pessoa a preparar-se: a segunda mostra o exercício.
const TROCAR = new Set(['Plank'])

rmSync('public/exercicios', { recursive: true, force: true })
mkdirSync('public/exercicios', { recursive: true })
const saida = {}
for (const linha of readFileSync('scripts/execucao.txt', 'utf8').trim().split('\n')) {
  const [nome, id, ...passos] = linha.trim().split('|')
  saida[slug(nome)] = { img: id === '-' ? 0 : 1, passos }
  if (id === '-') continue
  for (const [i, n] of (TROCAR.has(id) ? [1, 0] : [0, 1]).entries())
    await sharp(`${origem}/${id}~${n}.jpg`).resize(360, 240, { fit: 'contain', background: '#12261d' }).webp({ quality: 55 }).toFile(`public/exercicios/${slug(nome)}-${i}.webp`)
}
writeFileSync('src/saude/execucao.json', JSON.stringify(saida))
console.log(Object.keys(saida).length, 'exercícios;', Object.values(saida).filter((e) => e.img).length, 'com imagens')
