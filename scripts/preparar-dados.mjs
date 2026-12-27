// Gera src/viagens/mundo.json, src/viagens/cidades.json e os ícones.
// Uso: node scripts/preparar-dados.mjs <ne_10m_populated_places.geojson>
// Fontes: Natural Earth (domínio público), através de world-atlas e natural-earth-vector.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import paises from 'i18n-iso-countries'
import sharp from 'sharp'
import { feature } from 'topojson-client'

const require = createRequire(import.meta.url)
const nomes = new Intl.DisplayNames(['pt-PT'], { type: 'region' })
// Mercator num quadro de 1000 de largura. A app usa a mesma conta (ver projecao.ts).
const X = (lng) => ((lng + 180) / 360) * 1000
const Y = (lat) => 500 - (1000 / (2 * Math.PI)) * Math.log(Math.tan(Math.PI / 4 + (Math.max(-58, Math.min(83.5, lat)) * Math.PI) / 360))

const atlas = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'))
const mundo = []
for (const f of feature(atlas, atlas.objects.countries).features) {
  const a2 = f.id ? paises.numericToAlpha2(f.id) : undefined
  if (a2 === 'AQ') continue
  const poligonos = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  let d = ''
  for (const anel of poligonos.flat()) {
    // Anéis que passam os 180° (Rússia, Fiji): segue a linha sem saltar e desenha-os nos dois lados.
    let volta = 0
    const seguido = anel.map(([lng, lat], i) => {
      const salto = i ? lng - anel[i - 1][0] : 0
      if (Math.abs(salto) > 180) volta -= Math.sign(salto) * 360
      return [lng + volta, lat]
    })
    const lngs = seguido.map(([l]) => l)
    const desvios = [0, ...(Math.max(...lngs) > 180.01 ? [-360] : []), ...(Math.min(...lngs) < -180.01 ? [360] : [])]
    for (const desvio of desvios) {
      let anterior = ''
      const pts = []
      for (const [lng, lat] of seguido) {
        const p = `${X(lng + desvio).toFixed(1)},${Y(lat).toFixed(1)}`
        if (p !== anterior) pts.push(p)
        anterior = p
      }
      if (pts.length > 2) d += `M${pts.join('L')}Z`
    }
  }
  if (d) mundo.push({ a2: a2 ?? '', nome: a2 ? nomes.of(a2) : f.properties.name, d })
}
writeFileSync('src/viagens/mundo.json', JSON.stringify(mundo))

// Nomes que a fonte traz na forma brasileira.
const PT = { Moscou: 'Moscovo', Copenhague: 'Copenhaga', Amsterdã: 'Amesterdão', Bucareste: 'Bucareste', Teerã: 'Teerão', Bagdá: 'Bagdade', Cingapura: 'Singapura', Tóquio: 'Tóquio', Oslo: 'Oslo', Nairóbi: 'Nairobi', 'Nova Iorque': 'Nova Iorque', 'Nova York': 'Nova Iorque', Estocolmo: 'Estocolmo', Helsinque: 'Helsínquia', Tiblíssi: 'Tbilissi', Hanói: 'Hanói', Bangcoc: 'Banguecoque', Riad: 'Riade', Gotemburgo: 'Gotemburgo', Madri: 'Madrid', Zagrebe: 'Zagreb', Vilnius: 'Vílnius', Mônaco: 'Mónaco', Antuérpia: 'Antuérpia', Quioto: 'Quioto', 'Cidade do Cabo': 'Cidade do Cabo', Iaundê: 'Iaundé' }
const cidades = JSON.parse(readFileSync(process.argv[2], 'utf8')).features.map(({ properties: p, geometry: g }) => {
  const v = (k) => p[k] ?? p[k.toUpperCase()] ?? p[k.toLowerCase()]
  const nome = v('name')
  const pt = PT[v('name_pt')] ?? v('name_pt') ?? nome
  const [lng, lat] = g.coordinates
  return { linha: [pt, pt === nome ? '' : nome, v('iso_a2') === '-99' ? '' : v('iso_a2'), +lat.toFixed(2), +lng.toFixed(2)], pop: v('pop_max') ?? 0 }
})
cidades.sort((a, b) => b.pop - a.pop)
writeFileSync('src/viagens/cidades.json', JSON.stringify(cidades.map((c) => c.linha)))

// O iPhone e o Android recortam o ícone à sua maneira: recebem-no sem cantos redondos.
const icone = readFileSync('public/icone.svg', 'utf8')
const cheio = icone.replace(' rx="116"', '')
await Promise.all([[192, 'folha-192', icone], [512, 'folha-512', icone], [512, 'folha-recorte-512', cheio], [180, 'apple-touch-icon', cheio]].map(([t, n, svg]) => sharp(Buffer.from(svg), { density: 300 }).resize(t, t).png().toFile(`public/${n}.png`)))
console.log(mundo.length, 'países;', cidades.length, 'cidades')
