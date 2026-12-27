import { useState } from 'react'
import { diasSemCopia, guardarCopia } from '../base/copia'
import { definir } from '../base/db'
import { useDefinicao, useMetas } from '../base/metas'
import { aplicar, lerFicheiro, type Ficheiro, type Resultado } from '../base/sync'
import { useCategorias } from '../financas/definicoes'
import { importarCotacoes, importarFinancasAntigas, type Categorias } from '../financas/importar'
import { ROTINA_BASE, type Rotina } from '../planeador/Dia'
import { avisar, Cabeca, Cartao, Folha, Formulario } from '../ui/ui'
import { CriarPin } from '../Trinco'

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
      <p className="nota">{dias === null ? 'Ainda não exportaste neste aparelho.' : dias === 0 ? 'Exportado hoje.' : `Última exportação há ${n(dias, 'dia', 'dias')}.`} O ficheiro leva tudo e não vai cifrado: guarda-o num sítio só teu.</p>
      <div className="acoes" style={{ marginTop: 14 }}><button className="bt ouro" disabled={espera} onClick={() => sair(true)}>{espera ? 'A preparar…' : 'Exportar tudo'}</button><button className="bt" disabled={espera} onClick={() => sair(false)}>Exportar sem fotos</button></div>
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
        setTexto(`Finanças Pessoais: ${n(await importarFinancasAntigas(t), 'registo acrescentado', 'registos acrescentados')}. O que já cá estava não mudou.`)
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
      <p className="nota">Aceita o ficheiro exportado por esta app, o <strong>dados.json</strong> e o <strong>cotacoes.json</strong> das Finanças Pessoais.</p>
      <label className="bt ouro" style={{ marginTop: 14, cursor: 'pointer' }}>{espera ? 'A ler…' : 'Escolher ficheiro'}<input type="file" accept=".json,application/json" hidden disabled={espera} onChange={(e) => { abrir(e.target.files?.[0]); e.target.value = '' }} /></label>
      {texto && <p className={erro ? 'erro' : 'nota'} role={erro ? 'alert' : 'status'} style={{ marginTop: 12 }}>{texto}</p>}
      {previsto && <Folha titulo="Importar estes dados?" fechar={() => setPrevisto(null)}>
        <p className="nota" style={{ marginBottom: 12 }}>Exportado em {new Date(previsto.f.exportadoEm).toLocaleString('pt-PT')}{previsto.f.comFotos ? '' : ', sem fotos'}. Em cada registo fica a versão mais recente.</p>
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
  const rotina = useDefinicao<Rotina>('rotina', ROTINA_BASE)
  const cats = useCategorias()
  const [aberto, setAberto] = useState<'' | 'metas' | 'rotina' | 'categorias' | 'pin'>('')
  const fechar = () => setAberto('')
  return (
    <>
      <Cabeca titulo="Definições" />
      <div className="grelha g2">
        <Copia />
        <Importar />
        <Cartao titulo="Personalizar"><ul className="lista">
          {([['metas', 'Metas', 'Sono, água, treinos e foco'], ['rotina', 'Rotina', 'Passos da manhã e do fecho'], ['categorias', 'Categorias de despesas e receitas', 'Também as contas e cartões'], ['pin', 'Mudar o PIN', 'Só vale neste aparelho']] as const).map(([k, nome, sub]) => (
            <li key={k}><button className="toque" onClick={() => setAberto(k)}><strong>{nome}</strong><span>{sub}</span></button></li>
          ))}
        </ul></Cartao>
        <Cartao titulo="Sobre os teus dados"><p className="nota">Ficam só neste aparelho. A app não os envia para lado nenhum. O PIN impede olhares curiosos, mas não cifra os dados. Se apagares os dados do site ou a app do ecrã principal, perdes o que não exportaste.</p></Cartao>
      </div>
      {aberto === 'metas' && <Folha titulo="Metas" fechar={fechar}><Formulario inicial={{ ...metas }} campos={[
        { n: 'sono', r: 'Sono por noite (h)', t: 'numero', obrig: true, meio: true }, { n: 'copos', r: 'Copos de água (250 ml)', t: 'numero', obrig: true, meio: true },
        { n: 'treinosAlvo', r: 'Treinos por semana', t: 'numero', obrig: true, meio: true }, { n: 'treinosMin', r: 'Mínimo de treinos', t: 'numero', obrig: true, meio: true },
        { n: 'foco', r: 'Foco por semana (h)', t: 'numero', obrig: true, meio: true }, { n: 'focoCasamento', r: 'Com casamento (h)', t: 'numero', obrig: true, meio: true }, { n: 'ecra', r: 'Telemóvel por dia (h)', t: 'numero', obrig: true },
      ]} gravar={(v) => { if (Object.values(v).some((x) => (x as number) <= 0)) throw new Error('As metas têm de ser maiores do que zero.'); return definir('metas', v) }} /></Folha>}
      {aberto === 'rotina' && <Folha titulo="Rotina" fechar={fechar}><Formulario inicial={{ manha: rotina.manha.join('\n'), fecho: rotina.fecho.join('\n') }} campos={[{ n: 'manha', r: 'Manhã, um passo por linha', t: 'area' }, { n: 'fecho', r: 'Fecho, um passo por linha', t: 'area' }]} gravar={(v) => definir('rotina', { manha: linhas(v.manha), fecho: linhas(v.fecho) } satisfies Rotina)} /></Folha>}
      {aberto === 'categorias' && <Folha titulo="Categorias, uma por linha" fechar={fechar}><Formulario inicial={{ receita: cats.receita.join('\n'), fixa: cats.fixa.join('\n'), variavel: cats.variavel.join('\n'), origens: cats.origens.join('\n') }} campos={[
        { n: 'variavel', r: 'Despesas variáveis', t: 'area', obrig: true }, { n: 'fixa', r: 'Despesas fixas', t: 'area', obrig: true }, { n: 'receita', r: 'Receitas', t: 'area', obrig: true }, { n: 'origens', r: 'Contas e cartões', t: 'area' },
      ]} gravar={(v) => definir('financas.categorias', { receita: linhas(v.receita), fixa: linhas(v.fixa), variavel: linhas(v.variavel), origens: linhas(v.origens) } satisfies Categorias)} /></Folha>}
      {aberto === 'pin' && <Folha titulo="Mudar o PIN" fechar={fechar}><CriarPin feito={() => { fechar(); avisar('PIN mudado') }} /></Folha>}
    </>
  )
}
