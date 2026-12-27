import { useState } from 'react'
import { diasDoMes, hoje, nomeMes, somarDias } from '../base/datas'
import { eur, num } from '../base/numeros'
import { patrimonio, totais } from '../financas/calculo'
import { FecharMes } from '../financas/FecharMes'
import { useFinancas } from '../financas/useFinancas'
import { EditarMedida } from '../saude/Medidas'
import { QuadradosMes } from '../saude/Habitos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, useVivos, Vazio } from '../ui/ui'
import { LinhaObjetivo } from './Objetivos'
import { useTreinosPorDia } from './RegistoSemanal'
import { useFontes } from './useFontes'

const MEDIDAS = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['peito', 'Peito', 'cm'], ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm']] as const
const mesAntes = (m: string) => somarDias(`${m}-01`, -1).slice(0, 7)
const mesDepois = (m: string) => somarDias(`${m}-28`, 5).slice(0, 7)

/** Revisão mensal do dia 5: o mês que acabou, num só ecrã. */
export function Revisao() {
  const [mes, setMes] = useState(() => mesAntes(hoje().slice(0, 7)))
  const [medida, setMedida] = useState(false)
  const [fechar, setFechar] = useState(false)
  const f = useFinancas()
  const fontes = useFontes()
  const objetivos = useVivos('objetivos').filter((o) => o.trimestre === 0)
  const medidas = [...useVivos('medidas')].sort((a, b) => b.data.localeCompare(a.data))
  const treinos = useTreinosPorDia()(diasDoMes(mes))
  const t = totais(f, mes)
  const p = patrimonio(f, mes)
  const antes = patrimonio(f, mesAntes(mes))
  // As medidas do dia 5 de cada mês fecham o mês anterior.
  const limite = `${mesDepois(mes)}-15`
  const [m1, m0] = medidas.filter((m) => m.data <= limite)
  return (
    <>
      <Cabeca titulo="Revisão do mês" sub={`${nomeMes(mes)}. Faz-se no dia 5 do mês seguinte.`}>
        <button className="bt icone" aria-label="Mês anterior" onClick={() => setMes(mesAntes(mes))}><Icone nome="esquerda" /></button>
        <button className="bt icone" aria-label="Mês seguinte" onClick={() => setMes(mesDepois(mes))}><Icone nome="direita" /></button>
      </Cabeca>
      <div className="grelha g2">
        <Cartao titulo="Património" icone="financas" area="financas" lado={<button className="bt mini" onClick={() => setFechar(true)}>Fechar mês</button>}>
          <p className="valor grande">{eur(p)}</p>
          {p !== null && antes !== null && <p className={p >= antes ? 'bom' : 'mau'}>{p >= antes ? '+' : ''}{eur(p - antes)} face ao mês anterior</p>}
          {p === null && <p className="nota">Falta a conta bancária ou o valor das posições deste mês.</p>}
          <table className="tabela" style={{ marginTop: 14 }}><tbody>
            <tr><td>Receitas</td><td className="d">{eur(t.receitas)}</td></tr><tr><td>Despesas</td><td className="d">{eur(t.despesas)}</td></tr>
            <tr><td>Investido</td><td className="d">{eur(t.investido)}</td></tr><tr><td>Taxa de poupança</td><td className="d">{t.taxa === null ? '—' : `${num(t.taxa, 0)} %`}</td></tr>
          </tbody></table>
        </Cartao>
        <Cartao titulo="Medidas" icone="saude" area="saude" lado={<button className="bt mini" onClick={() => setMedida(true)}>Registar</button>}>
          {m1 ? <table className="tabela"><thead><tr><th /><th className="d">Agora</th><th className="d">Diferença</th></tr></thead><tbody>{MEDIDAS.map(([k, nome, un]) => {
            const [a, b] = [m1[k], m0?.[k] ?? null]
            return <tr key={k}><td>{nome}</td><td className="d">{a === null ? '—' : `${num(a)} ${un}`}</td><td className="d">{a !== null && b !== null ? `${a > b ? '+' : ''}${num(a - b)}` : '—'}</td></tr>
          })}</tbody></table> : <Vazio texto="Ainda sem medidas registadas." />}
          <p className="nota" style={{ marginTop: 12 }}>{treinos.ginasio} treinos de ginásio e {treinos.cardio} de cardio neste mês.</p>
        </Cartao>
        <Cartao titulo="Hábitos" area="saude"><QuadradosMes mes={mes} /></Cartao>
        <Cartao titulo="Objetivos 2027" icone="alvo" lado={<a className="nota" href="#/planeador/objetivos">Abrir</a>}>
          {objetivos.length ? <ul className="lista">{objetivos.map((o) => <LinhaObjetivo key={o.id} o={o} fontes={fontes} />)}</ul> : <Vazio texto="Ainda sem objetivos." />}
        </Cartao>
      </div>
      {medida && <EditarMedida medida={{ data: hoje() }} fechar={() => setMedida(false)} />}
      {fechar && <FecharMes mes={mes} fechar={() => setFechar(false)} />}
    </>
  )
}
