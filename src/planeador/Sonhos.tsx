import { useState } from 'react'
import { alterar, apagar, criar } from '../base/db'
import type { Sonho } from '../base/tipos'
import { avisar, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'
import { reduzir } from '../viagens/Fotos'

/** As imagens do que se quer alcançar, ligadas (ou não) a um objetivo. */
export function Sonhos() {
  const sonhos = useVivos('sonhos')
  const objetivos = useVivos('objetivos')
  const [ver, setVer] = useState<Sonho | null>(null)
  const [espera, setEspera] = useState(false)
  const nome = (s: Sonho) => s.legenda || (objetivos.find((o) => o.id === s.objetivoId)?.titulo ?? '')
  async function juntar(ficheiros: File[]) {
    setEspera(true)
    try {
      for (const f of ficheiros) await criar('sonhos', { objetivoId: '', legenda: '', imagem: await reduzir(f) })
    } catch {
      avisar('Não foi possível guardar a imagem.')
    }
    setEspera(false)
  }
  return (
    <div className="grelha" style={{ marginBottom: 16 }}>
      <Cartao titulo="Quadro de sonhos" icone="foto" lado={<label className="bt mini" style={{ cursor: 'pointer' }}>{espera ? 'A guardar…' : 'Juntar imagens'}<input type="file" accept="image/*" multiple hidden disabled={espera} onChange={(e) => { juntar([...(e.target.files ?? [])]); e.target.value = '' }} /></label>}>
        {sonhos.length ? <div className="sonhos">{sonhos.map((s) => <button key={s.id} aria-label={nome(s) || 'Abrir imagem'} onClick={() => setVer(s)}><img src={s.imagem} alt="" loading="lazy" /><span>{nome(s)}</span></button>)}</div>
          : <Vazio desenho="moldura" texto="Junta uma imagem do que queres viver este ano." />}
        {ver && <Folha titulo={nome(ver) || 'Imagem'} fechar={() => setVer(null)} larga>
          <img className="sonho-grande" src={ver.imagem} alt={nome(ver)} />
          <Formulario inicial={{ legenda: ver.legenda, objetivoId: ver.objetivoId }} campos={[{ n: 'objetivoId', r: 'Objetivo', t: 'escolha', op: [['', 'Nenhum'], ...objetivos.map((o) => [o.id, o.titulo] as const)] }, { n: 'legenda', r: 'Legenda' }]}
            gravar={(v) => alterar('sonhos', ver.id, v as Partial<Sonho>)} apagar={() => apagar('sonhos', ver.id)} />
        </Folha>}
      </Cartao>
    </div>
  )
}
