import { hoje, nomeMes, somarDias } from '../base/datas'
import { criar } from '../base/db'
import { eur } from '../base/numeros'
import type { Mes } from '../base/tipos'
import { Folha, Formulario } from '../ui/ui'
import { resumoAtivos } from './calculo'
import { useFinancas } from './useFinancas'

/** Guarda a conta bancária e fixa o valor das carteiras num mês. */
export function FecharMes({ mes, fechar }: { mes: string; fechar: () => void }) {
  const f = useFinancas()
  const atual = f.meses.find((m) => m.mes === mes)
  const agora = Math.round(resumoAtivos(f, f.ativos).valor * 100) / 100
  // Os preços de hoje só servem para o mês em curso ou para o que acabou de fechar.
  const recente = mes === hoje().slice(0, 7) || mes === somarDias(`${hoje().slice(0, 7)}-01`, -1).slice(0, 7)
  // A chave refaz o formulário quando os dados acabam de ser lidos; sem ela, as carteiras ficavam a 0.
  return (
    <Folha titulo={`Fechar ${nomeMes(mes)}`} fechar={fechar}>
      <p className="nota" style={{ marginBottom: 14 }}>Valor atual das carteiras: {eur(agora)}.{!recente && ' Este mês já passou há mais tempo: escreve o valor que tinham nessa altura.'}</p>
      <Formulario key={`${atual?.updatedAt}|${agora}`} inicial={{ conta: atual?.conta, posicoes: atual?.posicoes ?? (recente ? agora : null), patrimonioManual: atual?.patrimonioManual, notas: atual?.notas }} campos={[
        { n: 'conta', r: 'Saldo da conta bancária (€)', t: 'numero' },
        { n: 'posicoes', r: 'Valor das carteiras no fim do mês (€)', t: 'numero' },
        { n: 'patrimonioManual', r: 'Património escrito à mão (só se quiseres substituir a soma)', t: 'numero' },
        { n: 'notas', r: 'Notas', t: 'area' },
      ]} gravar={(v) => criar('meses', { ...v, mes } as unknown as Mes, mes)} />
    </Folha>
  )
}
