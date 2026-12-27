import { useState } from 'react'
import { hoje, nomeMes, somarDias } from '../base/datas'
import { criar } from '../base/db'
import { eur, lerNumero } from '../base/numeros'
import type { Mes } from '../base/tipos'
import { Folha, Formulario, type Campo } from '../ui/ui'
import { comValores, patrimonio, resumoAtivo, type DadosFinancas } from './calculo'
import { useFinancas } from './useFinancas'

const PREFIXO = 'ativo:'
type Valores = Record<string, unknown>

/** Valores finais de um mês: um por ativo, mais a conta. O património é a soma. */
function FormMes({ f, mes }: { f: DadosFinancas; mes: string }) {
  const atual = f.meses.find((m) => m.mes === mes)
  // Os preços de hoje só servem para o mês em curso ou para o que acabou de fechar.
  const recente = mes === hoje().slice(0, 7) || mes === somarDias(`${hoje().slice(0, 7)}-01`, -1).slice(0, 7)
  const soTotal = !atual?.valores && atual?.posicoes != null
  const valorDe = (id: string) => {
    if (atual?.valores) return atual.valores[id] ?? null
    const a = f.ativos.find((x) => x.id === id)
    return a && recente && !soTotal ? Math.round(resumoAtivo(f, a).valor * 100) / 100 : null
  }
  const carteira = new Map(f.carteiras.map((c) => [c.id, c.nome]))
  const ativos = f.ativos.map((a) => ({ id: a.id, nome: `${carteira.get(a.carteiraId) ?? 'Sem carteira'} · ${a.nome}` })).sort((a, b) => a.nome.localeCompare(b.nome))
  // Um ativo apagado entretanto continua a contar nos meses em que existiu.
  for (const id of Object.keys(atual?.valores ?? {})) if (!f.ativos.some((a) => a.id === id)) ativos.push({ id, nome: 'Ativo apagado' })

  const inicial: Valores = { conta: atual?.conta, patrimonioManual: atual?.patrimonioManual, notas: atual?.notas, ...Object.fromEntries(ativos.map((a) => [PREFIXO + a.id, valorDe(a.id)])) }
  const [v, setV] = useState(inicial)
  const paraMes = (x: Valores) => ({
    mes, conta: (x.conta as number | null) ?? null, patrimonioManual: (x.patrimonioManual as number | null) ?? null, notas: String(x.notas ?? ''),
    ...comValores(Object.fromEntries(ativos.map((a) => [a.id, (x[PREFIXO + a.id] as number | null) ?? null])), atual),
  })
  const agora = paraMes(v)
  const campos: Campo[] = [
    ...ativos.map((a): Campo => ({ n: PREFIXO + a.id, r: `${a.nome} (€)`, t: 'numero', meio: true })),
    { n: 'conta', r: 'Valor na conta (€)', t: 'numero' },
    { n: 'patrimonioManual', r: 'Património à mão (substitui a soma)', t: 'numero' },
    { n: 'notas', r: 'Notas', t: 'area' },
  ]
  return (
    <div onInput={(e) => {
      const dados = new FormData((e.target as HTMLInputElement).form!)
      setV(Object.fromEntries(campos.map((c) => { const s = String(dados.get(c.n) ?? ''); return [c.n, c.t === 'numero' ? lerNumero(s) : s] })))
    }}>
      <div className="soma" role="status">
        <p className="nota">{agora.patrimonioManual === null ? 'Património no fim do mês' : 'Património escrito à mão'}</p>
        <p className="valor">{eur(patrimonio({ ...f, meses: [agora as Mes] }, mes))}</p>
        <p className="nota">Ativos {eur(agora.posicoes)} + conta {eur(agora.conta)}</p>
      </div>
      {soTotal && ativos.length > 0 && <p className="nota" style={{ marginBottom: 16 }}>Este mês só tem o total dos ativos. Se preencheres os valores de cada um, a soma deles substitui-o.</p>}
      <Formulario inicial={inicial} campos={campos} gravar={(x) => criar('meses', paraMes(x), mes)} />
    </div>
  )
}

export function FecharMes({ mes, fechar }: { mes: string; fechar: () => void }) {
  const f = useFinancas()
  // A chave refaz o formulário quando os dados acabam de ser lidos; sem ela, os valores ficavam vazios.
  const chave = [f.meses.find((m) => m.mes === mes)?.updatedAt, ...f.carteiras.map((c) => c.updatedAt), ...f.ativos.map((a) => a.updatedAt), f.aportes.length].join('|')
  return <Folha titulo={`Valores finais de ${nomeMes(mes)}`} fechar={fechar}><FormMes key={chave} f={f} mes={mes} /></Folha>
}
