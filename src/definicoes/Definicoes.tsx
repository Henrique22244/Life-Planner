import { useState } from 'react'
import { diasSemCopia, guardarCopia } from '../base/copia'
import { definir } from '../base/db'
import { useDefinicao, useMetas } from '../base/metas'
import { aplicar, lerFicheiro, type Ficheiro, type Resultado } from '../base/sync'
import { categoriasDespesa, useCategorias } from '../financas/definicoes'
import { importarCotacoes, importarFinancasAntigas, type Categorias } from '../financas/importar'
import { ROTINA_BASE, type Rotina } from '../planeador/Dia'
import { aplicarTema, useTema } from '../ui/tema'
import { avisar, Cabeca, Cartao, Folha, Formulario } from '../ui/ui'
import { CriarPin } from '../Trinco'
import { Conta } from './Conta'

const linhas = (v: unknown) => String(v).split('\n').map((l) => l.trim()).filter(Boolean)
const n = (v: number, um: string, varios: string) => `${v} ${v === 1 ? um : varios}`

function Copia() {
  const [espera, setEspera] = useState(false)
  const dias = diasSemCopia()
  async function sair(comFotos: boolean) {
    setEspera(true)
    try { if (await guardarCopia(comFotos)) avisar('Ficheiro exportado') } catch (e) { avisar(`Não foi possível exportar: ${(e as Error).message}`) }
    setEspera(false)
  }
  return (
    <Cartao titulo="Passar para o outro aparelho">
      <p className="nota">{dias === null ? 'Ainda não exportaste neste aparelho.' : dias === 0 ? 'Exportado hoje.' : `Última exportação há ${n(dias, 'dia', 'dias')}.`}</p>
      <div className="acoes" style={{ marginTop: 16 }}><button className="bt ouro" disabled={espera} onClick={() => sair(true)}>{espera ? 'A preparar…' : 'Exportar tudo'}</button><button className="bt" disabled={espera} onClick={() => sair(false)}>Exportar sem fotos</button></div>
    </Cartao>
  )
}

/** Um só botão: reconhece a exportação desta app, o dados.json e o cotacoes.json. */
function Importar() {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState(false)
  const [previsto, setPrevisto] = useState<{ f: Ficheiro; r: Resultado } | null>(null)
  const [espera, setEspera] = useState(false)
  async function abrir(ficheiro?: File) {
    if (!ficheiro) return
    setEspera(true)
    setTexto('')
    setErro(false)
    try {
      const t = await ficheiro.text()
      let x: Record<string, unknown> | null = null
      try { x = JSON.parse(t) } catch { /* lerFicheiro explica o erro */ }
      if (x?.anos) {
        setTexto(`Finanças Pessoais: ${n(await importarFinancasAntigas(t), 'registo acrescentado', 'registos acrescentados')}.`)
      } else if (x?.precos) {
        const r = await importarCotacoes(t)
        setTexto(`${n(r.atualizados, 'preço atualizado', 'preços atualizados')}.${r.semPreco.length ? ` Sem cotação, ficam com o último preço: ${r.semPreco.join(', ')}.` : ''}`)
      } else {
        const f = lerFicheiro(t)
        setPrevisto({ f, r: await aplicar(f, true) })
      }
    } catch (e) {
      setErro(true)
      setTexto((e as Error).message)
    }
    setEspera(false)
  }
  const total = previsto ? previsto.r.criados + previsto.r.alterados + previsto.r.apagados : 0
  return (
    <Cartao titulo="Importar ficheiro">
      <label className="bt ouro" style={{ cursor: 'pointer' }}>{espera ? 'A ler…' : 'Escolher ficheiro'}<input type="file" accept=".json,application/json" hidden disabled={espera} onChange={(e) => { abrir(e.target.files?.[0]); e.target.value = '' }} /></label>
      {texto && <p className={erro ? 'erro' : 'nota'} role={erro ? 'alert' : 'status'} style={{ marginTop: 12 }}>{texto}</p>}
      {previsto && <Folha titulo="Importar estes dados?" fechar={() => setPrevisto(null)}>
        <p className="nota" style={{ marginBottom: 12 }}>Exportado em {new Date(previsto.f.exportadoEm).toLocaleString('pt-PT')}{previsto.f.comFotos ? '' : ', sem fotos'}.</p>
        <table className="tabela" style={{ marginBottom: 16 }}><tbody><tr><td>Novos</td><td className="d">{previsto.r.criados}</td></tr><tr><td>Alterados</td><td className="d">{previsto.r.alterados}</td></tr><tr><td>Apagados</td><td className="d">{previsto.r.apagados}</td></tr></tbody></table>
        {total ? <button className="bt ouro largo" onClick={async (e) => {
          const d = e.currentTarget.closest('dialog')
          try { await aplicar(previsto.f); avisar('Dados importados') } catch (x) { setErro(true); setTexto(`Nada foi alterado. ${(x as Error).message}`) }
          d?.close()
        }}>Importar</button> : <p>Já tens tudo o que está neste ficheiro.</p>}
      </Folha>}
    </Cartao>
  )
}

export function Definicoes() {
  const metas = useMetas()
  const nome = useDefinicao('nome', '')
  const tema = useTema()
  const rotina = useDefinicao<Rotina>('rotina', ROTINA_BASE)
  const cats = useCategorias()
  const [aberto, setAberto] = useState<'' | 'nome' | 'metas' | 'rotina' | 'categorias' | 'pin'>('')
  const fechar = () => setAberto('')
  return (
    <>
      <Cabeca titulo="Definições" />
      <div className="grelha g2">
        <Conta />
        <Copia />
        <Importar />
        <Cartao titulo="Personalizar"><ul className="lista">
          {([['nome', 'O teu nome'], ['metas', 'Metas'], ['rotina', 'Rotina'], ['categorias', 'Categorias'], ['pin', 'Mudar o PIN']] as const).map(([k, nome]) => (
            <li key={k}><button className="toque" onClick={() => setAberto(k)}><strong>{nome}</strong></button></li>
          ))}
        </ul></Cartao>
        <Cartao titulo="Aspeto deste aparelho"><div className="fichas">{([['creme', 'Creme'], ['noite', 'Noite']] as const).map(([t, r]) => <button key={t} aria-pressed={tema === t} onClick={() => aplicarTema(t)}>{r}</button>)}</div></Cartao>
      </div>
      {aberto === 'nome' && <Folha titulo="O teu nome" fechar={fechar}><Formulario inicial={{ nome }} campos={[{ n: 'nome', r: 'Como te trato no início' }]} gravar={(v) => definir('nome', v.nome)} /></Folha>}
      {aberto === 'metas' && <Folha titulo="Metas" fechar={fechar}><Formulario inicial={{ ...metas }} campos={[
        { n: 'sono', r: 'Sono por noite (h)', t: 'numero', obrig: true, meio: true }, { n: 'copos', r: 'Copos de água (250 ml)', t: 'numero', obrig: true, meio: true },
        { n: 'treinosAlvo', r: 'Treinos por semana', t: 'numero', obrig: true, meio: true }, { n: 'treinosMin', r: 'Mínimo de treinos', t: 'numero', obrig: true, meio: true },
        { n: 'foco', r: 'Foco por semana (h)', t: 'numero', obrig: true, meio: true }, { n: 'focoCasamento', r: 'Com casamento (h)', t: 'numero', obrig: true, meio: true }, { n: 'ecra', r: 'Telemóvel por dia (h)', t: 'numero', obrig: true },
      ]} gravar={(v) => { if (Object.values(v).some((x) => (x as number) <= 0)) throw new Error('As metas têm de ser maiores do que zero.'); return definir('metas', v) }} /></Folha>}
      {aberto === 'rotina' && <Folha titulo="Rotina" fechar={fechar}><Formulario inicial={{ manha: rotina.manha.join('\n'), fecho: rotina.fecho.join('\n') }} campos={[{ n: 'manha', r: 'Manhã, um passo por linha', t: 'area' }, { n: 'fecho', r: 'Fecho, um passo por linha', t: 'area' }]} gravar={(v) => definir('rotina', { manha: linhas(v.manha), fecho: linhas(v.fecho) } satisfies Rotina)} /></Folha>}
      {aberto === 'categorias' && <Folha titulo="Categorias, uma por linha" fechar={fechar}><Formulario inicial={{ receita: cats.receita.join('\n'), despesa: categoriasDespesa(cats).join('\n') }} campos={[
        { n: 'despesa', r: 'Despesas', t: 'area', obrig: true }, { n: 'receita', r: 'Receitas', t: 'area', obrig: true },
      ]} gravar={(v) => definir('financas.categorias', { receita: linhas(v.receita), fixa: [], variavel: linhas(v.despesa), origens: cats.origens } satisfies Categorias)} /></Folha>}
      {aberto === 'pin' && <Folha titulo="Mudar o PIN" fechar={fechar}><CriarPin feito={() => { fechar(); avisar('PIN mudado') }} /></Folha>}
    </>
  )
}
