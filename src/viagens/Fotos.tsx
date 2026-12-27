import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { alterar, apagar, criar, db } from '../base/db'
import type { Foto } from '../base/tipos'
import { avisar, Cartao, Folha, Formulario, Vazio } from '../ui/ui'

const LADO = 1600
/** Reduz a foto para caber no ficheiro de sincronização. */
async function reduzir(f: File): Promise<string> {
  const url = URL.createObjectURL(f)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k)
    c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function Fotos({ viagemId, aceita }: { viagemId: string; aceita: boolean }) {
  const fotos = useLiveQuery(() => db.fotos.where('viagemId').equals(viagemId).filter((f) => !f.deletedAt).toArray(), [viagemId]) ?? []
  const [ver, setVer] = useState<Foto | null>(null)
  const [espera, setEspera] = useState(false)
  async function juntar(ficheiros: File[]) {
    setEspera(true)
    let falhas = 0
    for (const f of ficheiros) {
      try {
        await criar('fotos', { viagemId, legenda: '', imagem: await reduzir(f) })
      } catch (e) {
        if (`${(e as Error).name}${(e as Error).message}`.includes('Quota')) {
          setEspera(false)
          return avisar('Sem espaço neste aparelho. Exporta sem fotos.')
        }
        falhas++
      }
    }
    setEspera(false)
    if (falhas) avisar(falhas === 1 ? 'Uma foto não pôde ser lida.' : `${falhas} fotos não puderam ser lidas.`)
  }
  return (
    <Cartao titulo="Fotos" icone="foto" lado={aceita && <label className="bt mini" style={{ cursor: 'pointer' }}>{espera ? 'A guardar…' : 'Juntar fotos'}<input type="file" accept="image/*" multiple hidden disabled={espera} onChange={(e) => { juntar([...(e.target.files ?? [])]); e.target.value = '' }} /></label>}>
      {fotos.length ? <div className="fotos">{fotos.map((f) => <button key={f.id} aria-label={f.legenda || 'Abrir foto'} onClick={() => setVer(f)}><img src={f.imagem} alt={f.legenda} loading="lazy" /></button>)}</div>
        : <Vazio texto={aceita ? 'Junta as tuas fotos desta viagem.' : 'As fotos ficam disponíveis depois da viagem, ou quando a marcares como visitada.'} />}
      {ver && <Folha titulo={ver.legenda || 'Foto'} fechar={() => setVer(null)} larga>
        <img className="foto-grande" src={ver.imagem} alt={ver.legenda} />
        <Formulario inicial={{ legenda: ver.legenda }} campos={[{ n: 'legenda', r: 'Legenda' }]} gravar={(v) => alterar('fotos', ver.id, v as Partial<Foto>)} apagar={() => apagar('fotos', ver.id)} />
      </Folha>}
    </Cartao>
  )
}
