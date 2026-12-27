import { hoje } from '../base/datas'
import { alterar, apagar, criar } from '../base/db'
import type { Habito } from '../base/tipos'
import { Folha, Formulario, useVivos } from '../ui/ui'

const CORES = [['', 'Automática'], ['azul', 'Azul'], ['terra', 'Terracota'], ['lilas', 'Lilás'], ['verde', 'Verde'], ['sol', 'Amarelo'], ['rosa', 'Rosa'], ['menta', 'Menta'], ['ameixa', 'Ameixa']] as const
const ICONES = [['flor', 'Flor'], ['gota', 'Gota'], ['haltere', 'Haltere'], ['corrida', 'Corrida'], ['passos', 'Passos'], ['lua', 'Lua'], ['sol', 'Sol'], ['livro', 'Livro'], ['caderno', 'Caderno'], ['meditar', 'Meditação'], ['computador', 'Computador'], ['brilho', 'Brilho'], ['mealheiro', 'Mealheiro'], ['telefone', 'Telefone'], ['lingua', 'Língua'], ['vassoura', 'Vassoura'], ['relogio', 'Relógio'], ['alvo', 'Alvo']] as const

export function EditarHabito({ habito, fechar }: { habito: Partial<Habito>; fechar: () => void }) {
  const habitos = useVivos('habitos')
  return (
    <Folha titulo={habito.id ? 'Editar hábito' : 'Novo hábito'} fechar={fechar}>
      <Formulario inicial={{ nome: '', metaSemana: 7, evitar: false, icone: 'flor', cor: '', ligacao: '', ...habito, alvo: habito.alvo || null, passo: habito.passo || null }} campos={[
        { n: 'nome', r: 'Hábito', obrig: true },
        { n: 'icone', r: 'Ícone', t: 'escolha', op: ICONES, meio: true }, { n: 'cor', r: 'Cor', t: 'escolha', op: CORES, meio: true },
        { n: 'alvo', r: 'Quantidade por dia', t: 'numero', meio: true }, { n: 'unidade', r: 'Unidade', sugestoes: ['min', 'páginas', 'passos', 'copos'], meio: true },
        { n: 'passo', r: 'Cada toque soma', t: 'numero', meio: true }, { n: 'metaSemana', r: 'Vezes por semana', t: 'numero', obrig: true, meio: true },
        { n: 'ligacao', r: 'Marca-se sozinho com', t: 'escolha', op: [['', 'Nada, marco eu'], ['agua', 'A água'], ['sono', 'O sono'], ['treino', 'Os treinos'], ['diario', 'O diário'], ['leitura', 'As páginas lidas na estante']] },
        { n: 'evitar', r: 'É um hábito a evitar', t: 'sim' },
      ]} gravar={(v) => {
        const evitar = v.evitar as boolean
        const dados = {
          nome: v.nome as string, metaSemana: Math.min(7, Math.max(1, Math.round(v.metaSemana as number))), evitar, desde: habito.desde || hoje(),
          icone: v.icone as string, cor: v.cor as string, unidade: v.unidade as string,
          alvo: evitar ? 0 : Math.max(0, (v.alvo as number) ?? 0), passo: Math.max(0, (v.passo as number) ?? 0), ligacao: (evitar ? undefined : v.ligacao || undefined) as Habito['ligacao'],
        }
        return habito.id ? alterar('habitos', habito.id, dados) : criar('habitos', { ...dados, ordem: Math.max(0, ...habitos.map((h) => h.ordem)) + 1 })
      }} apagar={habito.id ? () => apagar('habitos', habito.id!) : undefined} />
    </Folha>
  )
}
