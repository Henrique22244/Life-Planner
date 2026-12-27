import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { hoje } from '../base/datas'
import { db, definir, guardarDiario } from '../base/db'
import { useDefinicao } from '../base/metas'
import { Cartao, Folha, Formulario } from '../ui/ui'

interface TDesafio { id: string; titulo: string; dias: number }
const NENHUM: TDesafio = { id: '', titulo: '', dias: 7 }

/** Um desafio curto. Falhar um dia não faz recuar: fica-se no mesmo degrau. */
export function Desafio() {
  const d = useDefinicao<TDesafio>('desafio', NENHUM)
  const dia = hoje()
  const chave = `desafio:${d.id}`
  const marcados = useLiveQuery(async () => (await db.diario.where('chave').equals(chave).toArray()).filter((x) => !x.deletedAt && x.numero === 1).map((x) => x.data), [chave]) ?? []
  const [editar, setEditar] = useState(false)
  const n = Math.min(d.dias, marcados.length)
  const hojeFeito = marcados.includes(dia)
  const acabou = d.id !== '' && n >= d.dias
  // Degraus ao longo da encosta, do sopé (0) ao cume.
  const ponto = (i: number) => { const t = i / d.dias; return [34 + 196 * t, 124 - 92 * t ** 1.25 + Math.sin(t * 9) * 5] as const }
  return (
    <Cartao titulo={d.id ? d.titulo : 'Desafio de 7 dias'} icone="bandeira" lado={d.id ? <span className="nota numero">{n} de {d.dias} dias</span> : undefined}>
      <svg className="encosta" viewBox="0 0 300 150" role="img" aria-label={d.id ? `${n} de ${d.dias} dias subidos` : 'Sem desafio'}>
        <path className="serra-tras" d="M0 150V96l48-30 40 26 60-52 66 60 40-22 46 34v38z" /><path className="serra" d="M0 150v-14L70 104l58-24 50-36 52-28 26 40 44 42v52z" /><path className="neve" d="M205 30l25-14 14 22-12-4-9 7-8-9z" />
        <polyline points={Array.from({ length: d.dias + 1 }, (_, i) => ponto(i).join(',')).join(' ')} className="trilho" />
        {Array.from({ length: d.dias }, (_, i) => { const [x, y] = ponto(i + 1); return <circle key={i} cx={x} cy={y} r={i < n ? 5.5 : 4} className={i < n ? 'aceso' : 'degrau'} /> })}
        <path className={acabou ? 'mastro aceso' : 'mastro'} d="M230 30V4l18 6-18 7" />
      </svg>
      {!d.id || acabou
        ? <button className="bt ouro largo" onClick={() => setEditar(true)}>{acabou ? 'Conseguiste. Escolher o próximo' : 'Escolher um desafio'}</button>
        : <button className={`bt largo ${hojeFeito ? '' : 'ouro'}`} aria-pressed={hojeFeito} onClick={() => guardarDiario(dia, chave, { numero: hojeFeito ? 0 : 1 })}>{hojeFeito ? 'Feito hoje' : 'Consegui hoje'}</button>}
      {editar && <Folha titulo="Novo desafio" fechar={() => setEditar(false)}>
        <Formulario inicial={{ titulo: '', dias: 7 }} campos={[{ n: 'titulo', r: 'O desafio', obrig: true, dica: 'Na cama às 23h', sugestoes: ['Na cama às 23h', 'Sem açúcar', 'Sem redes sociais', 'Ler antes de dormir'] }, { n: 'dias', r: 'Quantos dias', t: 'numero', obrig: true }]}
          gravar={(v) => definir('desafio', { id: crypto.randomUUID(), titulo: v.titulo as string, dias: Math.min(30, Math.max(3, Math.round(v.dias as number))) } satisfies TDesafio)} />
      </Folha>}
    </Cartao>
  )
}
