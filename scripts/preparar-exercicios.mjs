// Gera public/exercicios/*.webp e src/saude/execucao.json a partir de scripts/execucao.txt.
// Uso: node scripts/preparar-exercicios.mjs <pasta images/dual do open-exercise-muscles>
// Imagens: Everkinetic, coloridas por open-exercise-muscles (github.com/ABaiMate/open-exercise-muscles), CC BY-SA 4.0.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const origem = process.argv[2]
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

rmSync('public/exercicios', { recursive: true, force: true })
mkdirSync('public/exercicios', { recursive: true })
const saida = {}
for (const linha of readFileSync('scripts/execucao.txt', 'utf8').trim().split(/\r?\n/)) {
  const [nome, id, ...passos] = linha.trim().split('|')
  saida[slug(nome)] = { img: id === '-' ? 0 : 1, passos }
  if (id === '-') continue
  for (const n of [0, 1]) await sharp(`${origem}/ek_${id}_${n + 1}.png`).webp({ quality: 80 }).toFile(`public/exercicios/${slug(nome)}-${n}.webp`)
}
writeFileSync('src/saude/execucao.json', JSON.stringify(saida))
console.log(Object.keys(saida).length, 'exercícios;', Object.values(saida).filter((e) => e.img).length, 'com imagens')
