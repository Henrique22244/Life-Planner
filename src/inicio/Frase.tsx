import { useEffect, useRef, useState } from 'react'
import { dataCurta, hoje } from '../base/datas'
import { criar, guardarDiario } from '../base/db'
import { eur } from '../base/numeros'
import { useDiario } from '../base/useDiario'
import { categoriasDespesa, useCategorias } from '../financas/definicoes'
import { avisar } from '../ui/ui'
import { interpretar, type Pedido } from './interpretar'

function descrever(p: Pedido, dia: string): string {
  const em = (d: string) => (d && d !== dia ? `, ${dataCurta(d)}` : '')
  if (p.tipo === 'agua') return `${p.copos} ${p.copos === 1 ? 'copo' : 'copos'} de água`
  if (p.tipo === 'tarefa') return `Tarefa «${p.titulo}»${p.prazo ? `, até ${dataCurta(p.prazo)}` : ''}`
  if (p.tipo === 'bloco') return `Na agenda: «${p.titulo}», ${p.inicio} – ${p.fim}${em(p.data)}`
  return `${p.tipo === 'despesa' ? 'Despesa' : 'Receita'} de ${eur(p.valor)} em ${p.categoria}${em(p.data)}`
}

/** Uma caixa para tudo: a frase vai para as finanças, a agenda, as tarefas ou a água. */
export function Frase({ foco, aoGuardar }: { foco?: boolean; aoGuardar?: () => void }) {
  const caixa = useRef<HTMLInputElement>(null)
  // O showModal() da folha dá o cursor a quem tiver `autofocus`; o autoFocus do React não escreve o atributo.
  useEffect(() => { if (foco) caixa.current!.setAttribute('autofocus', '') }, [foco])
  const cats = useCategorias()
  const dia = hoje()
  const copos = useDiario(dia).get('agua')?.numero ?? 0
  const [texto, setTexto] = useState('')
  const [comoTarefa, setComoTarefa] = useState(false)
  const lido = interpretar(texto, dia, { receita: cats.receita, despesa: categoriasDespesa(cats) })
  const pedido: Pedido | null = lido && comoTarefa ? { tipo: 'tarefa', titulo: texto.trim(), prazo: '' } : lido

  async function gravar() {
    if (!pedido) return
    const p = pedido
    if (p.tipo === 'agua') await guardarDiario(dia, 'agua', { numero: copos + p.copos })
    else if (p.tipo === 'tarefa') await criar('tarefas', { titulo: p.titulo, prazo: p.prazo, prioridade: 'Média', categoria: '', estado: 'Por fazer', notas: '' })
    else if (p.tipo === 'bloco') {
      const tipo = /estud/i.test(p.titulo) ? 'Foco' : /treino|ginásio|corr/i.test(p.titulo) ? 'Treino' : 'Compromisso'
      await criar('blocos', { titulo: p.titulo, data: p.data, inicio: p.inicio, fim: p.fim, tipo })
    } else {
      await criar('movimentos', { tipo: p.tipo, natureza: p.tipo === 'despesa' ? 'variavel' : '', categoria: p.categoria, descricao: p.descricao, origem: '', valor: p.valor, data: p.data, viagemId: '' })
    }
    avisar(descrever(p, dia))
    setTexto('')
    setComoTarefa(false)
    aoGuardar?.()
  }

  return (
    <form className="frase" onSubmit={(e) => { e.preventDefault(); gravar() }}>
      <div className="linha">
        <input ref={caixa} className="entrada cresce" value={texto} onChange={(e) => { setTexto(e.target.value); setComoTarefa(false) }} aria-label="Adicionar com uma frase" placeholder="café 1,20 · estudar 15h" autoComplete="off" />
        <button className="bt ouro" disabled={!pedido}>Guardar</button>
      </div>
      {pedido && <p className="nota">{descrever(pedido, dia)}{lido && (lido.tipo === 'despesa' || lido.tipo === 'bloco') && <button type="button" className="bt mini" aria-pressed={comoTarefa} onClick={() => setComoTarefa(!comoTarefa)}>{comoTarefa ? 'Desfazer' : 'É uma tarefa'}</button>}</p>}
    </form>
  )
}
