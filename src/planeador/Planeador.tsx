import { useState } from 'react'
import { hoje } from '../base/datas'
import { Segmentos } from '../ui/ui'
import { Carta } from './Carta'
import { Dia } from './Dia'
import { Objetivos } from './Objetivos'
import { RegistoSemanal } from './RegistoSemanal'
import { Revisao } from './Revisao'
import { Semana } from './Semana'
import { Tarefas } from './Tarefas'

const SECOES: [string, string][] = [
  ['planeador/dia', 'Dia'], ['planeador/semana', 'Semana'], ['planeador/tarefas', 'Tarefas'], ['planeador/objetivos', 'Objetivos'],
  ['planeador/registo', 'Registo semanal'], ['planeador/revisao', 'Revisão do mês'], ['planeador/carta', 'Carta'],
]
export function Planeador({ secao }: { secao?: string }) {
  const [data, setData] = useState(hoje)
  // Sem secção escolhida: dia no iPhone, semana no Windows.
  const s = secao || (window.innerWidth < 900 ? 'dia' : 'semana')
  return (
    <>
      <Segmentos itens={SECOES} atual={`planeador/${s}`} />
      {s === 'dia' && <Dia data={data} mudar={setData} />}
      {s === 'semana' && <Semana data={data} mudar={setData} />}
      {s === 'tarefas' && <Tarefas />}
      {s === 'objetivos' && <Objetivos />}
      {s === 'registo' && <RegistoSemanal />}
      {s === 'revisao' && <Revisao />}
      {s === 'carta' && <Carta />}
    </>
  )
}
