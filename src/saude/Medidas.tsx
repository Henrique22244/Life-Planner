import { useState } from 'react'
import { dataCompleta, dataCurta, hoje } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import { num } from '../base/numeros'
import type { Medida } from '../base/tipos'
import { Grafico } from '../ui/graficos'
import { Cabeca, Cartao, Folha, Formulario, useVivos, Vazio } from '../ui/ui'

export const TIPOS = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['peito', 'Peito', 'cm'], ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm']] as const

export function EditarMedida({ medida, fechar }: { medida: Partial<Medida>; fechar: () => void }) {
  return (
    <Folha titulo={medida.id ? 'Editar medidas' : 'Registar medidas'} fechar={fechar}>
      <Formulario inicial={medida as Record<string, unknown>} campos={[
        { n: 'data', r: 'Dia', t: 'data', obrig: true, meio: true },
        ...TIPOS.map(([n, nome, un]) => ({ n, r: `${nome} (${un})`, t: 'numero' as const, meio: true })),
      ]} gravar={async (v) => {
        if (TIPOS.every(([k]) => v[k] === null)) throw new Error('Escreve pelo menos uma medida.')
        if (medida.id && medida.data === v.data) return alterar('medidas', medida.id, v as Partial<Medida>)
        if (medida.id) await apagar('medidas', medida.id)
        return criar('medidas', v as unknown as Medida, String(v.data))
      }} apagar={medida.id ? () => apagar('medidas', medida.id!) : undefined} />
    </Folha>
  )
}

export function Medidas() {
  const medidas = [...useVivos('medidas')].sort((a, b) => a.data.localeCompare(b.data))
  const [editar, setEditar] = useState<Partial<Medida> | null>(null)
  return (
    <>
      <Cabeca titulo="Peso e medidas" sub="No dia 5 de cada mês, nas mesmas condições."><button className="bt ouro" onClick={() => setEditar({ data: hoje() })}>Registar medidas</button></Cabeca>
      {!medidas.length ? <Cartao><Vazio texto="O primeiro registo é a tua partida para 2027." /></Cartao> : (
        <div className="grelha g3">
          {TIPOS.map(([k, nome, un]) => {
            const ms = medidas.filter((m) => m[k] !== null)
            return <Cartao key={k} titulo={nome} lado={ms.length > 0 && <span className="nota">{num(ms.at(-1)![k])} {un}</span>}>
              <Grafico tipo="linha" altura={170} rotulos={ms.map((m) => dataCurta(m.data))} formato={(v) => `${num(v)} ${un}`} series={[{ nome, cor: 'var(--saude)', valores: ms.map((m) => m[k]) }]} />
            </Cartao>
          })}
          <Cartao titulo="Registos"><ul className="lista">{[...medidas].reverse().map((m) => (
            <li key={m.id}><button className="toque" onClick={() => setEditar(m)}><strong>{dataCompleta(m.data)}</strong><span>{TIPOS.filter(([k]) => m[k] !== null).map(([k, n, un]) => `${n} ${num(m[k])} ${un}`).join(' · ')}</span></button></li>
          ))}</ul></Cartao>
        </div>
      )}
      {editar && <EditarMedida medida={editar} fechar={() => setEditar(null)} />}
    </>
  )
}
