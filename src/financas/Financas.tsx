import { useEffect, useState } from 'react'
import { hoje, MESES, mesesDoAno, nomeMes, somarDias } from '../base/datas'
import { definir } from '../base/db'
import { eur, num, pct, soma } from '../base/numeros'
import type { Movimento } from '../base/tipos'
import { BarrasH, Grafico } from '../ui/graficos'
import { arvores, Faixa } from '../ui/Faixa'
import { Icone } from '../ui/icones'
import { Barra, Cabeca, Cartao, Folha, Formulario, Segmentos, Vazio } from '../ui/ui'
import { anos, patrimonio, porCategoria, projetar, ritmoInvestimento, totais, ultimoPatrimonio } from './calculo'
import { Carteiras } from './Carteiras'
import { useObjetivosFinancas } from './definicoes'
import { FecharMes } from './FecharMes'
import { Fixas } from './Fixas'
import { lancarFixas } from './recorrentes'
import { Orcamento } from './Orcamento'
import { DespesaRapida, EditarMovimento, ListaMovimentos } from './Movimentos'
import { useFinancas } from './useFinancas'

const SECOES: [string, string][] = [['financas/mes', 'Mês'], ['financas/ano', 'Ano'], ['financas/carteiras', 'Carteiras'], ['financas/objetivos', 'Poupança e reforma']]

const porNaturezaDe = (despesas: Movimento[]): [string, Movimento[]][] =>
  [['Despesas fixas', despesas.filter((m) => m.natureza === 'fixa')], ['Despesas variáveis', despesas.filter((m) => m.natureza !== 'fixa')]]

function VistaMes() {
  const f = useFinancas()
  const obj = useObjetivosFinancas()
  const [mes, setMes] = useState(() => hoje().slice(0, 7))
  const [novo, setNovo] = useState<'' | 'rapida' | 'receita' | 'despesa' | 'fechar'>('')
  const t = totais(f, mes)
  const p = patrimonio(f, mes)
  const ultimo = ultimoPatrimonio(f)
  const fecho = f.meses.find((m) => m.mes === mes)
  const porGuardar = fecho?.valores && p !== null ? p - (fecho.conta ?? 0) - soma(Object.values(fecho.valores), (v) => v) : 0
  const doMes = f.movimentos.filter((m) => m.data.startsWith(mes))
  const porNatureza = porNaturezaDe(doMes.filter((m) => m.tipo === 'despesa'))
  useEffect(() => { lancarFixas() }, [])
  return (
    <>
      <Faixa cena="jardim" n={arvores(ultimo?.valor ?? 0)} titulo={nomeMes(mes)} sub={ultimo ? `Património de ${eur(ultimo.valor, 0)}` : undefined}>
        <button className="bt icone" aria-label="Mês anterior" onClick={() => setMes(somarDias(`${mes}-01`, -1).slice(0, 7))}><Icone nome="esquerda" /></button>
        <select className="simples" aria-label="Ano" value={mes.slice(0, 4)} onChange={(e) => setMes(`${e.target.value}-${mes.slice(5)}`)}>{[...new Set([...anos(f), Number(mes.slice(0, 4))])].sort().map((a) => <option key={a}>{a}</option>)}</select>
        <button className="bt icone" aria-label="Mês seguinte" onClick={() => setMes(somarDias(`${mes}-28`, 5).slice(0, 7))}><Icone nome="direita" /></button>
        <button className="bt ouro" onClick={() => setNovo('rapida')}><Icone nome="mais" />Despesa</button>
      </Faixa>
      <div className="grelha g4 numeros">
        <Cartao titulo="Receitas"><p className="valor">{eur(t.receitas)}</p><p className="nota">{t.dividendos > 0 ? `inclui ${eur(t.dividendos)} de dividendos` : ' '}</p></Cartao>
        <Cartao titulo="Despesas"><p className="valor">{eur(t.despesas)}</p><p className="nota">{eur(t.fixas)} fixas · {eur(t.variaveis)} variáveis</p></Cartao>
        <Cartao titulo="Investido"><p className="valor">{eur(t.investido)}</p><p className="nota">Saldo líquido {eur(t.liquido)}</p></Cartao>
        <Cartao titulo="Taxa de poupança"><p className="valor">{pct(t.taxa)}</p>{obj.taxaPoupanca > 0 && <><div style={{ margin: '10px 0 6px' }}><Barra valor={(t.taxa ?? 0) / obj.taxaPoupanca} /></div><p className="nota">meta de {pct(obj.taxaPoupanca)}</p></>}</Cartao>
      </div>
      <div className="grelha g21" style={{ marginTop: 16 }}>
        <Cartao titulo="Movimentos" lado={<div className="acoes"><button className="bt mini" onClick={() => setNovo('receita')}>+ Receita</button><button className="bt mini" onClick={() => setNovo('despesa')}>+ Despesa completa</button></div>}>
          <ListaMovimentos movs={doMes} vazio="Ainda sem movimentos neste mês." />
        </Cartao>
        <div className="lado">
          <Cartao titulo="Património no fim do mês" lado={<button className="bt mini" onClick={() => setNovo('fechar')}>{fecho ? 'Editar valores' : 'Pôr valores'}</button>}>
            <p className="valor">{eur(p)}</p>
            {fecho && fecho.patrimonioManual === null && <table className="tabela" style={{ marginTop: 12 }}><tbody>
              {fecho.valores ? Object.entries(fecho.valores).map(([id, v]) => <tr key={id}><td>{f.ativos.find((a) => a.id === id)?.nome ?? 'Ativo apagado'}</td><td className="d">{eur(v)}</td></tr>) : <tr><td>Ativos</td><td className="d">{eur(fecho.posicoes)}</td></tr>}
              {porGuardar >= 0.01 && <tr><td className="fraco">Por guardar, ao preço atual</td><td className="d">{eur(porGuardar)}</td></tr>}
              <tr><td>Conta</td><td className="d">{eur(fecho.conta)}</td></tr>
            </tbody></table>}
          </Cartao>
          <Orcamento despesas={doMes.filter((m) => m.tipo === 'despesa')} />
          <Fixas />
          {porNatureza.map(([nome, ms]) => <Cartao key={nome} titulo={nome} lado={<strong className="numero">{eur(soma(ms, (m) => m.valor))}</strong>}>{ms.length ? <BarrasH itens={porCategoria(ms)} formato={(v) => eur(v)} /> : <Vazio desenho="moedas" texto="Ainda sem despesas neste mês." />}</Cartao>)}
        </div>
      </div>
      {novo === 'rapida' && <DespesaRapida fechar={() => setNovo('')} />}
      {(novo === 'receita' || novo === 'despesa') && <EditarMovimento mov={{ tipo: novo, ...(mes !== hoje().slice(0, 7) && { data: `${mes}-01` }) }} fechar={() => setNovo('')} />}
      {novo === 'fechar' && <FecharMes mes={mes} fechar={() => setNovo('')} />}
    </>
  )
}

function VistaAno() {
  const f = useFinancas()
  const [ano, setAno] = useState(() => Number(hoje().slice(0, 4)))
  const meses = mesesDoAno(ano)
  const ts = meses.map((m) => totais(f, m))
  const total = totais(f, String(ano))
  const ps = meses.map((m) => patrimonio(f, m))
  const doAno = f.movimentos.filter((m) => m.data.startsWith(String(ano)))
  const despesas = doAno.filter((m) => m.tipo === 'despesa')
  const receitas = doAno.filter((m) => m.tipo === 'receita')
  const listas: [string, { nome: string; valor: number }[]][] = [
    ...porNaturezaDe(despesas).map(([nome, ms]): [string, { nome: string; valor: number }[]] => [nome, porCategoria(ms)]), ['Receitas por categoria', porCategoria(receitas)],
  ]
  const nulo = (v: number) => (v === 0 ? null : v)
  return (
    <>
      <Cabeca titulo={String(ano)}><div className="fichas">{anos(f).map((a) => <button key={a} aria-pressed={a === ano} onClick={() => setAno(a)}>{a}</button>)}</div></Cabeca>
      <div className="grelha g4 numeros">
        <Cartao titulo="Receitas"><p className="valor">{eur(total.receitas, 0)}</p></Cartao><Cartao titulo="Despesas"><p className="valor">{eur(total.despesas, 0)}</p></Cartao>
        <Cartao titulo="Investido"><p className="valor">{eur(total.investido, 0)}</p></Cartao><Cartao titulo="Taxa de poupança"><p className="valor">{pct(total.taxa)}</p></Cartao>
      </div>
      <div className="grelha g2" style={{ marginTop: 16 }}>
        <Cartao titulo="Património no fim de cada mês"><Grafico tipo="linha" rotulos={MESES} formato={(v) => eur(v, 0)} series={[{ nome: 'Património', cor: 'var(--financas)', valores: ps }]} /></Cartao>
        <Cartao titulo="Receitas, despesas e investimento"><Grafico tipo="colunas" rotulos={MESES} formato={(v) => eur(v, 0)} series={[
          { nome: 'Receitas', cor: 'var(--financas)', valores: ts.map((t) => nulo(t.receitas)) }, { nome: 'Despesas', cor: 'var(--saude)', valores: ts.map((t) => nulo(t.despesas)) }, { nome: 'Investido', cor: 'var(--planeador)', valores: ts.map((t) => nulo(t.investido)) },
        ]} /></Cartao>
        <Cartao titulo="Mês a mês"><div className="rolar"><table className="tabela">
          <thead><tr><th>Mês</th><th className="d">Receitas</th><th className="d">Fixas</th><th className="d">Variáveis</th><th className="d">Investido</th><th className="d">Poupança</th><th className="d">Património</th></tr></thead>
          <tbody>{ts.map((t, i) => <tr key={meses[i]}><td>{MESES[i]}</td><td className="d">{eur(t.receitas)}</td><td className="d">{eur(t.fixas)}</td><td className="d">{eur(t.variaveis)}</td><td className="d">{eur(t.investido)}</td><td className="d">{pct(t.taxa)}</td><td className="d">{eur(ps[i])}</td></tr>)}</tbody>
        </table></div></Cartao>
        <div className="lado">{listas.map(([nome, itens]) => <Cartao key={nome} titulo={nome}>{itens.length ? <BarrasH itens={itens.slice(0, 12)} formato={(v) => eur(v)} /> : <Vazio desenho="moedas" texto={`Ainda sem movimentos em ${ano}.`} />}</Cartao>)}</div>
      </div>
    </>
  )
}

function VistaObjetivos() {
  const f = useFinancas()
  const o = useObjetivosFinancas()
  const [editar, setEditar] = useState(false)
  const ano = Number(hoje().slice(0, 4))
  const p = ultimoPatrimonio(f)
  // No início de um ano ainda não há reforços: usa-se o ritmo do ano anterior.
  const ritmo = ritmoInvestimento(f, ano) || ritmoInvestimento(f, ano - 1)
  const investidoAno = totais(f, String(ano)).investido
  const nAnos = Math.max(0, o.idadeReforma - o.idade)
  const serie = projetar(p?.valor ?? 0, ritmo, o.rentabilidade, nAnos * 12)
  const naReforma = serie.at(-1)!
  const chega = o.objetivoFinal > 0 ? serie.findIndex((v) => v >= o.objetivoFinal) : -1
  const pontos = Array.from({ length: nAnos + 1 }, (_, i) => i)
  return (
    <>
      <Cabeca titulo="Poupança e reforma"><button className="bt ouro" onClick={() => setEditar(true)}>Editar metas</button></Cabeca>
      <div className="grelha g3">
        <Cartao titulo={`Investido em ${ano}`}><p className="valor">{eur(investidoAno, 0)}</p>{o.objetivoAnual > 0 && <><div style={{ margin: '12px 0 8px' }}><Barra valor={investidoAno / o.objetivoAnual} /></div><p className="nota">meta de {eur(o.objetivoAnual, 0)}</p></>}</Cartao>
        <Cartao titulo="Ritmo mensal"><p className="valor">{eur(ritmo, 0)}</p></Cartao>
        <Cartao titulo="Na reforma"><p className="valor">{eur(naReforma, 0)}</p><p className="nota">{nAnos ? `aos ${o.idadeReforma} anos, cerca de ${eur((naReforma * o.taxaReforma) / 100 / 12, 0)} por mês` : 'Faltam as idades nas metas.'}</p></Cartao>
      </div>
      {nAnos > 0 && <div className="grelha" style={{ marginTop: 16 }}><Cartao titulo="Projeção">
        <Grafico tipo="linha" altura={260} rotulos={pontos.map((i) => String(ano + i))} formato={(v) => eur(v, 0)} alvo={o.objetivoFinal ? { nome: 'Objetivo', valor: o.objetivoFinal } : undefined} series={[{ nome: 'Património projetado', cor: 'var(--financas)', valores: pontos.map((i) => serie[i * 12]!) }]} />
        <p className="nota" style={{ marginTop: 12 }}>Parte de {eur(p?.valor ?? 0)}{p && ` (${nomeMes(p.mes)})`}, com {eur(ritmo, 0)} por mês e {num(o.rentabilidade)} % ao ano.{chega >= 0 && ` Chega ao objetivo daqui a ${num(chega / 12)} anos.`}</p>
      </Cartao></div>}
      {editar && <Folha titulo="Metas de poupança" fechar={() => setEditar(false)}><Formulario inicial={{ ...o }} campos={[
        { n: 'taxaPoupanca', r: 'Taxa de poupança (%)', t: 'numero', obrig: true, meio: true }, { n: 'objetivoAnual', r: 'Investir por ano (€)', t: 'numero', obrig: true, meio: true },
        { n: 'objetivoFinal', r: 'Objetivo final (€)', t: 'numero', obrig: true, meio: true }, { n: 'rentabilidade', r: 'Rentabilidade anual (%)', t: 'numero', obrig: true, meio: true },
        { n: 'idade', r: 'Idade atual', t: 'numero', obrig: true, meio: true }, { n: 'idadeReforma', r: 'Idade da reforma', t: 'numero', obrig: true, meio: true }, { n: 'taxaReforma', r: 'Levantar por ano na reforma (%)', t: 'numero', obrig: true },
      ]} gravar={(v) => definir('financas.objetivos', v)} /></Folha>}
    </>
  )
}

export function Financas({ secao }: { secao?: string }) {
  const s = secao || 'mes'
  return (
    <>
      <Segmentos itens={SECOES} atual={`financas/${s}`} />
      {s === 'mes' && <VistaMes />}
      {s === 'ano' && <VistaAno />}
      {s === 'carteiras' && <Carteiras />}
      {s === 'objetivos' && <VistaObjetivos />}
    </>
  )
}
