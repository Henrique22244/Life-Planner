import { useState } from 'react'
import { dataCompleta, hoje } from '../base/datas'
import { alterar, apagar, criar, definir } from '../base/db'
import { useDefinicao } from '../base/metas'
import { eur, num, pct } from '../base/numeros'
import type { Aporte, Ativo, Carteira, Dividendo } from '../base/tipos'
import { GraficoCircular } from '../ui/graficos'
import { Icone } from '../ui/icones'
import { avisar, Cabeca, Cartao, Folha, Formulario, Vazio } from '../ui/ui'
import { resumoAtivo, resumoAtivos, type DadosFinancas } from './calculo'
import { atualizarCotacoes, CHAVE_COTACOES, COTACOES, fonteDe, normal, useEstadoCotacoes, type Cotacoes } from './cotacoes'
import { useFinancas } from './useFinancas'

const Ganho = ({ v, r }: { v: number; r: number | null }) => <span className={v >= 0 ? 'bom' : 'mau'}>{v >= 0 ? '+' : ''}{eur(v)}{r !== null && ` (${r >= 0 ? '+' : ''}${pct(r, 1)})`}</span>

function FormAporte({ ativoId, aporte, fechar }: { ativoId: string; aporte: Partial<Aporte>; fechar: () => void }) {
  const id = aporte.id
  return (
    <Folha titulo={id ? 'Editar reforço' : 'Novo reforço'} fechar={fechar}>
      <Formulario inicial={{ data: hoje(), ...aporte }} campos={[
        { n: 'data', r: 'Dia', t: 'data', obrig: true }, { n: 'valor', r: 'Valor investido (€)', t: 'numero', obrig: true, meio: true }, { n: 'unidades', r: 'Unidades compradas', t: 'numero', obrig: true, meio: true },
      ]} gravar={(v) => (id ? alterar('aportes', id, v as Partial<Aporte>) : criar('aportes', { ...v, ativoId } as unknown as Aporte))} apagar={id ? () => apagar('aportes', id) : undefined} />
    </Folha>
  )
}
function FormDividendo({ ativoId, dividendo, fechar }: { ativoId: string; dividendo: Partial<Dividendo>; fechar: () => void }) {
  const id = dividendo.id
  return (
    <Folha titulo={id ? 'Editar dividendo' : 'Novo dividendo'} fechar={fechar}>
      <Formulario inicial={{ data: hoje(), ...dividendo }} campos={[{ n: 'data', r: 'Dia', t: 'data', meio: true }, { n: 'valor', r: 'Valor (€)', t: 'numero', obrig: true, meio: true }, { n: 'nota', r: 'Nota' }]}
        gravar={(v) => (id ? alterar('dividendos', id, v as Partial<Dividendo>) : criar('dividendos', { ...v, ativoId } as unknown as Dividendo))} apagar={id ? () => apagar('dividendos', id) : undefined} />
    </Folha>
  )
}
function FormAtivo({ ativo, fechar, apagado }: { ativo: Partial<Ativo> & { carteiraId: string }; fechar: () => void; apagado?: () => void }) {
  const f = useFinancas()
  const id = ativo.id
  return (
    <Folha titulo={id ? 'Editar ativo' : 'Novo ativo'} fechar={fechar}>
      <Formulario inicial={ativo as Record<string, unknown>} campos={[
        { n: 'nome', r: 'Nome', obrig: true }, { n: 'ticker', r: 'Ticker (SXR8.DE, BTC-EUR)', meio: true }, { n: 'preco', r: 'Preço atual (€)', t: 'numero', obrig: true, meio: true },
      ]} gravar={async (v) => {
        const dados = { ...v, carteiraId: ativo.carteiraId, precoEm: v.preco === ativo.preco ? (ativo.precoEm ?? '') : new Date().toISOString() } as unknown as Ativo
        await (id ? alterar('ativos', id, dados) : criar('ativos', dados))
        void atualizarCotacoes()
      }} apagar={id ? async () => {
        for (const x of f.aportes) if (x.ativoId === id) await apagar('aportes', x.id)
        for (const x of f.dividendos) if (x.ativoId === id) await apagar('dividendos', x.id)
        await apagar('ativos', id)
        apagado?.()
      } : undefined} />
    </Folha>
  )
}

function VerAtivo({ f, ativo, fechar }: { f: DadosFinancas; ativo: Ativo; fechar: () => void }) {
  const [aporte, setAporte] = useState<Partial<Aporte> | null>(null)
  const [dividendo, setDividendo] = useState<Partial<Dividendo> | null>(null)
  const [editar, setEditar] = useState(false)
  const r = resumoAtivo(f, ativo)
  const aportes = f.aportes.filter((x) => x.ativoId === ativo.id).sort((a, b) => b.data.localeCompare(a.data))
  const dividendos = f.dividendos.filter((x) => x.ativoId === ativo.id).sort((a, b) => b.data.localeCompare(a.data))
  return (
    <Folha titulo={ativo.nome} fechar={fechar} larga>
      <p className="valor">{eur(r.valor)}</p>
      <p style={{ marginBottom: 16 }}><Ganho v={r.ganho} r={r.rent} /></p>
      <table className="tabela"><tbody>
        <tr><td>Investido</td><td className="d">{eur(r.investido)}</td></tr>
        <tr><td>Unidades</td><td className="d">{num(r.unidades, 6)}</td></tr>
        <tr><td>Preço médio</td><td className="d">{r.unidades ? eur(r.investido / r.unidades) : '—'}</td></tr>
        <tr><td>Preço atual</td><td className="d">{eur(ativo.preco)}{ativo.precoEm && <span className="fraco"> · {dataCompleta(ativo.precoEm.slice(0, 10))}</span>}</td></tr>
        <tr><td>Dividendos</td><td className="d">{eur(r.dividendos)}</td></tr>
      </tbody></table>
      <div className="acoes" style={{ margin: '16px 0' }}><button className="bt ouro" onClick={() => setAporte({})}>Reforço</button><button className="bt" onClick={() => setDividendo({})}>Dividendo</button><button className="bt" onClick={() => setEditar(true)}>Editar ativo</button></div>
      <h2>Reforços</h2>
      {aportes.length ? <ul className="lista">{aportes.map((a) => <li key={a.id}><button className="toque" onClick={() => setAporte(a)}><strong>{a.data ? dataCompleta(a.data) : 'Sem data'}</strong><span>{num(a.unidades, 6)} unidades</span></button><span className="numero">{eur(a.valor)}</span></li>)}</ul> : <Vazio texto="Sem reforços." />}
      {dividendos.length > 0 && <><h2 style={{ marginTop: 16 }}>Dividendos</h2><ul className="lista">{dividendos.map((d) => <li key={d.id}><button className="toque" onClick={() => setDividendo(d)}><strong>{d.data ? dataCompleta(d.data) : 'Sem data'}</strong><span>{d.nota}</span></button><span className="numero">{eur(d.valor)}</span></li>)}</ul></>}
      {aporte && <FormAporte ativoId={ativo.id} aporte={aporte} fechar={() => setAporte(null)} />}
      {dividendo && <FormDividendo ativoId={ativo.id} dividendo={dividendo} fechar={() => setDividendo(null)} />}
      {editar && <FormAtivo ativo={ativo} fechar={() => setEditar(false)} apagado={fechar} />}
    </Folha>
  )
}

const SEM_COTACOES: Cotacoes = {}
/** O que falta para os preços se atualizarem sozinhos: a chave, um erro, ou ativos que a internet não conhece. */
function AvisoCotacoes({ ativos, pedirChave }: { ativos: Ativo[]; pedirChave: () => void }) {
  const { erro } = useEstadoCotacoes()
  const chave = useDefinicao(CHAVE_COTACOES, '')
  const cotacoes = useDefinicao(COTACOES, SEM_COTACOES)
  const bolsa = ativos.some((a) => fonteDe(a.ticker) === 'bolsa')
  const semPreco = [...new Set(ativos.filter((a) => !fonteDe(a.ticker) || cotacoes[normal(a.ticker)]?.preco === 0).map((a) => a.nome))]
  if (!bolsa && !erro && !semPreco.length) return null
  return (
    <div className="pilha" style={{ marginBottom: 16 }}>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {semPreco.length > 0 && <p className="nota">Sem cotação automática, ficam com o último preço: {semPreco.join(', ')}.</p>}
      {bolsa && <p className="nota">{chave ? 'As ações usam o último fecho da Xetra, uma vez por dia.' : 'Falta uma chave gratuita para atualizar as ações.'} <button className="bt mini" onClick={pedirChave}>{chave ? 'Mudar a chave' : 'Pôr a chave'}</button></p>}
    </div>
  )
}

export function Carteiras() {
  const f = useFinancas()
  const [ver, setVer] = useState('')
  const [novo, setNovo] = useState('')
  const [carteira, setCarteira] = useState<Partial<Carteira> | null>(null)
  const [pedeChave, setPedeChave] = useState(false)
  const chave = useDefinicao(CHAVE_COTACOES, '')
  const { ocupado } = useEstadoCotacoes()
  const total = resumoAtivos(f, f.ativos)
  const cs = f.carteiras.map((c) => {
    const ativos = f.ativos.filter((a) => a.carteiraId === c.id)
    return { c, ativos, r: resumoAtivos(f, ativos) }
  }).sort((a, b) => b.r.valor - a.r.valor)
  const aberto = f.ativos.find((a) => a.id === ver)
  const precoEm = f.ativos.map((a) => a.precoEm.slice(0, 10)).filter(Boolean).sort().at(-1)
  return (
    <>
      <Cabeca titulo="Carteiras" sub={precoEm ? `Preços de ${dataCompleta(precoEm)}` : undefined}>
        <button className="bt" disabled={ocupado} onClick={async () => { if (!(await atualizarCotacoes())) avisar('Preços em dia') }}>{ocupado ? 'A atualizar…' : 'Atualizar preços'}</button><a className="bt" href="#/definicoes">Importar cotações</a><button className="bt ouro" onClick={() => setCarteira({})}><Icone nome="mais" />Carteira</button>
      </Cabeca>
      <AvisoCotacoes ativos={f.ativos} pedirChave={() => setPedeChave(true)} />
      <div className="grelha g2" style={{ marginBottom: 16 }}>
        <Cartao titulo="Valor investido"><p className="valor grande">{eur(total.valor)}</p><p><Ganho v={total.ganho} r={total.rent} /></p><p className="nota" style={{ marginTop: 8 }}>{eur(total.investido)} em reforços · {eur(total.dividendos)} em dividendos</p></Cartao>
        <Cartao titulo="Distribuição">{cs.length ? <GraficoCircular itens={cs.filter((x) => x.r.valor > 0).map((x) => ({ nome: x.c.nome, valor: x.r.valor }))} formato={eur} /> : <Vazio desenho="moedas" texto="Cria uma carteira para veres como se reparte o que investes." />}</Cartao>
      </div>
      <div className="grelha g3">{cs.map(({ c, ativos, r }) => (
        <Cartao key={c.id} titulo={c.nome} lado={<button className="bt mini" onClick={() => setCarteira(c)}>Editar</button>}>
          <p className="valor">{eur(r.valor)}</p><p className="nota"><Ganho v={r.ganho} r={r.rent} /></p>
          <ul className="lista" style={{ margin: '12px 0' }}>{ativos.map((a) => {
            const x = resumoAtivo(f, a)
            return <li key={a.id}><button className="toque" onClick={() => setVer(a.id)}><strong>{a.nome}</strong><span>{num(x.unidades, 4)} × {eur(a.preco)}</span></button><span className="numero">{eur(x.valor)}</span></li>
          })}</ul>
          <button className="bt mini" onClick={() => setNovo(c.id)}><Icone nome="mais" tamanho={16} />Ativo</button>
        </Cartao>
      ))}</div>
      {aberto && <VerAtivo key={aberto.id} f={f} ativo={aberto} fechar={() => setVer('')} />}
      {pedeChave && <Folha titulo="Chave das cotações" fechar={() => setPedeChave(false)}>
        <p className="nota" style={{ marginBottom: 16 }}>Pede uma chave gratuita em <a href="https://www.alphavantage.co/support/#api-key" target="_blank" rel="noreferrer">alphavantage.co</a> e cola-a aqui. Basta uma vez: segue para os outros aparelhos com a sincronização.</p>
        <Formulario inicial={{ chave }} campos={[{ n: 'chave', r: 'Chave' }]} gravar={async (v) => { await definir(CHAVE_COTACOES, v.chave); void atualizarCotacoes() }} />
      </Folha>}
      {novo && <FormAtivo ativo={{ carteiraId: novo }} fechar={() => setNovo('')} />}
      {carteira && <Folha titulo={carteira.id ? 'Editar carteira' : 'Nova carteira'} fechar={() => setCarteira(null)}>
        <Formulario inicial={carteira as Record<string, unknown>} campos={[{ n: 'nome', r: 'Nome', obrig: true }, { n: 'tipo', r: 'Tipo', dica: 'ETF, ações, PPR…' }, { n: 'cashback', r: 'É de cashback', t: 'sim' }]}
          gravar={(v) => (carteira.id ? alterar('carteiras', carteira.id, v as Partial<Carteira>) : criar('carteiras', v as unknown as Carteira))}
          apagar={carteira.id && !f.ativos.some((a) => a.carteiraId === carteira.id) ? () => apagar('carteiras', carteira.id!) : undefined} />
      </Folha>}
    </>
  )
}
