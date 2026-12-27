import { useState } from 'react'
import { alterar, apagar, criar } from '../base/db'
import type { Texto } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'

export function Carta() {
  const textos = [...useVivos('textos')].sort((a, b) => a.ordem - b.ordem)
  const [editar, setEditar] = useState<Partial<Texto> | null>(null)
  return (
    <>
      <Cabeca titulo="Carta pessoal" sub="O teu porquê, os mínimos e as regras."><button className="bt ouro" onClick={() => setEditar({})}><Icone nome="mais" />Secção</button></Cabeca>
      {!textos.length && <Cartao><Vazio texto="Escreve porque queres chegar aos teus objetivos." /></Cartao>}
      <div className="grelha g2">{textos.map((t) => (
        <Cartao key={t.id} titulo={t.titulo} lado={<button className="bt mini" onClick={() => setEditar(t)}>Editar</button>}><p style={{ whiteSpace: 'pre-wrap' }}>{t.conteudo}</p></Cartao>
      ))}</div>
      {editar && <Folha titulo={editar.id ? 'Editar secção' : 'Nova secção'} fechar={() => setEditar(null)}>
        <Formulario inicial={{ titulo: '', conteudo: '', ...editar }} campos={[{ n: 'titulo', r: 'Título', obrig: true }, { n: 'conteudo', r: 'Texto', t: 'area', obrig: true }]}
          gravar={(v) => (editar.id ? alterar('textos', editar.id, v as Partial<Texto>) : criar('textos', { ...v, chave: '', ordem: (textos.at(-1)?.ordem ?? 0) + 1 } as unknown as Texto))}
          apagar={editar.id ? () => apagar('textos', editar.id!) : undefined} />
      </Folha>}
    </>
  )
}
