import { useState, type FormEvent } from 'react'
import { hoje, nomeMes, somarDias } from '../base/datas'
import { eur, lerNumero } from '../base/numeros'
import { avisar, Folha } from '../ui/ui'
import { comValores, resumoAtivo } from './calculo'
import { guardarMes, type Mudanca } from './guardarMes'
import { useFinancas } from './useFinancas'

const CONTA = 'conta'
const MANUAL = 'patrimonioManual'
const NOTAS = 'notas'
const escrito = (v: number | null) => (v === null ? '' : String(v).replace('.', ','))

/**
 * Valores finais de um mês. Chegam em alturas diferentes, por isso cada um tem o seu botão: o guardado
 * fica fixo, e os ativos por guardar seguem o preço.
 */
export function FecharMes({ mes, fechar }: { mes: string; fechar: () => void }) {
  const f = useFinancas()
  /** O que se escreveu e ainda não se guardou, por campo. */
  const [rascunho, setRascunho] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const atual = f.meses.find((m) => m.mes === mes)
  // Os preços de hoje só servem para o mês em curso ou para o que acabou de fechar.
  const recente = mes === hoje().slice(0, 7) || mes === somarDias(`${hoje().slice(0, 7)}-01`, -1).slice(0, 7)
  const soTotal = !atual?.valores && atual?.posicoes != null

  const carteira = new Map(f.carteiras.map((c) => [c.id, c.nome]))
  const ativos = f.ativos.map((a) => ({ id: a.id, nome: `${carteira.get(a.carteiraId) ?? 'Sem carteira'} · ${a.nome}` })).sort((a, b) => a.nome.localeCompare(b.nome))
  // Um ativo apagado entretanto continua a contar nos meses em que existiu.
  for (const id of Object.keys(atual?.valores ?? {})) if (!f.ativos.some((a) => a.id === id)) ativos.push({ id, nome: 'Ativo apagado' })

  const guardado = (k: string) => (k === CONTA ? atual?.conta : k === MANUAL ? atual?.patrimonioManual : atual?.valores?.[k]) ?? null
  const doPreco = (k: string) => {
    const a = f.ativos.find((x) => x.id === k)
    return a && recente && !soTotal ? Math.round(resumoAtivo(f, a).valor * 100) / 100 : null
  }
  const valor = (k: string) => (k in rascunho ? lerNumero(rascunho[k]!) : guardado(k) ?? doPreco(k))
  const escrever = (k: string, texto: string) => { setErro(''); setRascunho((r) => ({ ...r, [k]: texto })) }

  const rascunhos = Object.fromEntries(ativos.filter((a) => a.id in rascunho).map((a) => [a.id, valor(a.id)]))
  const posicoes = comValores(f, rascunhos, atual, recente).posicoes
  const manual = valor(MANUAL)
  const conta = valor(CONTA)
  const faltam = ativos.filter((a) => guardado(a.id) === null).length

  /** Guarda os campos pedidos, com o que lá está à vista. */
  async function guardar(campos: string[]): Promise<boolean> {
    if (campos.some((k) => k !== NOTAS && rascunho[k]?.trim() && valor(k) === null)) { setErro('Escreve só números nos valores.'); return false }
    const m: Mudanca = {}
    const valores: Record<string, number | null> = {}
    for (const k of campos) {
      if (k === NOTAS) m.notas = (rascunho[k] ?? atual?.notas ?? '').trim()
      else if (k === CONTA || k === MANUAL) m[k] = valor(k)
      // Um campo vazio em que não se mexeu não é um valor.
      else if (k in rascunho || valor(k) !== null) valores[k] = valor(k)
    }
    try {
      await guardarMes(f, mes, recente, { ...m, valores })
    } catch (e) { setErro((e as Error).message); return false }
    setErro('')
    setRascunho((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !campos.includes(k))))
    return true
  }

  const linha = (k: string, nome: string) => {
    const preso = guardado(k) !== null && !(k in rascunho)
    return (
      <div key={k} className="valor-mes" data-guardado={preso || undefined}>
        <label className="campo"><span>{nome} (€){preso && ' · guardado'}</span>
          <input inputMode="decimal" autoComplete="off" readOnly={preso} value={rascunho[k] ?? escrito(valor(k))} onChange={(e) => escrever(k, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !preso) { e.preventDefault(); void guardar([k]) } }} /></label>
        <button type="button" className={`bt ${preso ? '' : 'ouro'}`} aria-label={`${preso ? 'Alterar' : 'Guardar'} ${nome}`} disabled={!preso && !(k in rascunho) && valor(k) === null}
          onClick={() => (preso ? escrever(k, escrito(guardado(k))) : void guardar([k]))}>{preso ? 'Alterar' : 'Guardar'}</button>
      </div>
    )
  }
  async function tudo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const dialogo = e.currentTarget.closest('dialog')
    if (await guardar([...ativos.map((a) => a.id), CONTA, MANUAL, NOTAS])) { avisar('Valores guardados'); dialogo?.close() }
  }
  return (
    <Folha titulo={`Valores finais de ${nomeMes(mes)}`} fechar={fechar}>
      <div className="soma" role="status">
        <p className="nota">{manual === null ? 'Património no fim do mês' : 'Património escrito à mão'}</p>
        <p className="valor">{eur(manual ?? (conta === null || posicoes === null ? null : conta + posicoes))}</p>
        <p className="nota">Ativos {eur(posicoes)} + conta {eur(conta)}</p>
      </div>
      {ativos.length > 0 && <p className="nota" style={{ marginBottom: 16 }}>{soTotal
        ? 'Este mês só tem o total dos ativos. Se guardares o valor de um, a soma dos guardados substitui-o.'
        : `Um valor guardado já não muda. ${faltam ? `Por guardar: ${faltam}${recente ? ', a seguir o preço' : ''}.` : 'Estão todos guardados.'} Para soltar um, carrega em Alterar, apaga-o e guarda.`}</p>}
      <form className="form" onSubmit={tudo} noValidate>
        {ativos.map((a) => linha(a.id, a.nome))}
        {linha(CONTA, 'Valor na conta')}
        {linha(MANUAL, 'Património à mão, substitui a soma')}
        <div className="valor-mes">
          <label className="campo"><span>Notas</span><textarea value={rascunho[NOTAS] ?? atual?.notas ?? ''} onChange={(e) => escrever(NOTAS, e.target.value)} /></label>
          <button type="button" className="bt ouro" aria-label="Guardar notas" disabled={!(NOTAS in rascunho)} onClick={() => void guardar([NOTAS])}>Guardar</button>
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="bt">Guardar tudo e fechar</button>
      </form>
    </Folha>
  )
}
