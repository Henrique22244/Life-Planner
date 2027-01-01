import { useRef } from 'react'
import { diasDaSemana, hoje, segunda } from '../base/datas'
import { useMetas } from '../base/metas'
import { lerNumero, num } from '../base/numeros'
import { useDiarioEntre } from '../base/useDiario'
import { avisar, Barra, Cartao, useVivos } from '../ui/ui'
import { focoDaSemana, focoPorDia, guardarFoco, horasValidas } from './horasFoco'
import { metaFoco } from './RegistoSemanal'
import './semana.css'

/** Horas de foco de um dia, escritas à mão, e o que já somam na semana. */
export function Foco({ data }: { data: string }) {
  const metas = useMetas()
  const semana = diasDaSemana(data)
  const porDia = focoPorDia(useDiarioEntre(semana[0]!, semana[6]!))
  const s = useVivos('semanas').find((x) => x.inicio === segunda(data))
  const horas = porDia.get(data)
  const total = focoDaSemana(semana[0]!, porDia, s?.foco) ?? 0
  const meta = metaFoco(s, metas)
  const caixa = useRef<HTMLInputElement>(null)
  const escrito = horas === undefined ? '' : String(horas).replace('.', ',')
  const guardar = (mais = 0) => {
    const c = caixa.current!
    const n = lerNumero(c.value)
    const novo = mais ? Math.round(((n ?? 0) + mais) * 100) / 100 : n
    if ((n === null && c.value.trim()) || (novo !== null && !horasValidas(novo))) {
      c.value = escrito
      return avisar('Escreve as horas de foco entre 0 e 24.')
    }
    if (novo !== (horas ?? null)) void guardarFoco(data, novo)
  }
  return (
    <Cartao titulo="Foco" icone="relogio" area="planeador" lado={<a className="nota numero" href="#/planeador/registo">{num(total, 2)} de {meta} h na semana</a>}>
      <div className="foco-dia">
        <label className="campo"><span>{data === hoje() ? 'Hoje (h)' : 'Neste dia (h)'}</span>
          <input key={`${data}|${escrito}`} ref={caixa} inputMode="decimal" autoComplete="off" placeholder="Ex.: 3" defaultValue={escrito} onBlur={() => guardar()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
        <button className="bt" onClick={() => guardar(0.5)}>+ 30 min</button><button className="bt" onClick={() => guardar(1)}>+ 1 h</button>
      </div>
      <Barra valor={total / meta} />
      {!porDia.size && s?.foco != null && <p className="nota" style={{ marginTop: 8 }}>Tinhas escrito {num(s.foco, 2)} h no total desta semana. Ao preencheres um dia, passa a contar só a soma dos dias.</p>}
    </Cartao>
  )
}
