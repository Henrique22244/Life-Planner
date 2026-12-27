import { useEffect, useState } from 'react'
import { Frase } from '../inicio/Frase'
import { Icone, type NomeIcone } from './icones'
import { Folha } from './ui'

type Item = [caminho: string, nome: string, icone: NomeIcone, cor: string]
const DIA: Item[] = [['', 'Início', 'inicio', 'terra'], ['planeador/semana', 'Calendário', 'planeador', 'azul'], ['planeador/tarefas', 'Tarefas', 'lista', 'menta'], ['habitos', 'Hábitos', 'flor', 'rosa'], ['planeador/objetivos', 'Objetivos', 'alvo', 'verde'], ['diario', 'Diário', 'caderno', 'lilas'], ['estante', 'Estante', 'livro', 'terra'], ['ano', 'O meu ano', 'bandeira', 'sol'], ['planeador/revisao', 'Revisão do mês', 'rever', 'ameixa']]
const AREAS: Item[] = [['saude', 'Saúde', 'saude', 'terra'], ['financas', 'Finanças', 'financas', 'verde'], ['viagens', 'Viagens', 'viagens', 'azul'], ['vida', 'Roda da vida', 'roda', 'ameixa']]
const BARRA: Item[] = [DIA[0]!, ['planeador', 'Planeador', 'planeador', 'azul'], DIA[3]!, AREAS[1]!]

/** Qual dos separadores fica aceso. O dia, o registo e a carta não têm separador próprio: contam como calendário. */
export function ativo(area: string, secao = ''): string {
  if (area !== 'planeador') return area
  const c = `planeador/${secao}`
  return DIA.some(([x]) => x === c) ? c : 'planeador/semana'
}

const guardado = (c: string) => localStorage.getItem(c) === '1'
const Ligacao = ([c, nome, icone, cor]: Item, atual: string) => <a key={c} href={`#/${c}`} data-cor={cor} title={nome} aria-current={c === atual ? 'page' : undefined}><Icone nome={icone} tamanho={22} /><span>{nome}</span></a>

export function Menu({ area, secao }: { area: string; secao?: string }) {
  const [estreito, setEstreito] = useState(() => guardado('vida.menu.estreito'))
  const [fechado, setFechado] = useState(() => guardado('vida.menu.areas'))
  const [rapido, setRapido] = useState(false)
  const [mais, setMais] = useState(false)
  const atual = ativo(area, secao)
  useEffect(() => setMais(false), [area, secao])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('dialog[open]')) setRapido(true) } }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
  const mudar = (chave: string, v: boolean, f: (v: boolean) => void) => { localStorage.setItem(chave, v ? '1' : '0'); f(v) }
  const naBarra = area === 'planeador' ? 'planeador' : area
  return (
    <>
      <nav className={`lateral ${estreito ? 'estreito' : ''}`} aria-label="Menu">
        <div className="marca"><img src="./icone.svg" width="30" height="30" alt="" /><span>Life Planner</span></div>
        <button className="rapido" title="Adicionar rápido (Ctrl K)" onClick={() => setRapido(true)}><Icone nome="mais" /><span>Adicionar</span><kbd>Ctrl K</kbd></button>
        <div className="itens">
          {DIA.map((i) => Ligacao(i, atual))}
          <button className="grupo" aria-expanded={!fechado} onClick={() => mudar('vida.menu.areas', !fechado, setFechado)}><span>Áreas da vida</span><Icone nome="direita" tamanho={16} /></button>
          {(!fechado || estreito) && AREAS.map((i) => Ligacao(i, atual))}
        </div>
        <div className="fim">{Ligacao(['definicoes', 'Definições', 'definicoes', 'ameixa'], atual)}
          <button aria-label={estreito ? 'Alargar o menu' : 'Encolher o menu'} title={estreito ? 'Alargar o menu' : undefined} onClick={() => mudar('vida.menu.estreito', !estreito, setEstreito)}><Icone nome="recolher" tamanho={22} /><span>Encolher</span></button></div>
      </nav>
      <nav className="barra" aria-label="Menu">{BARRA.map((i) => Ligacao(i, naBarra))}
        <button aria-expanded={mais} aria-current={BARRA.some(([c]) => c === naBarra) ? undefined : 'page'} onClick={() => setMais(true)}><Icone nome="menu" tamanho={22} /><span>Mais</span></button></nav>
      {mais && <Folha titulo="Menu" fechar={() => setMais(false)}>
        <button className="bt ouro largo" onClick={() => { setMais(false); setRapido(true) }}><Icone nome="mais" />Adicionar rápido</button>
        <div className="menu-todos">{[...DIA, ...AREAS, ['definicoes', 'Definições', 'definicoes', 'ameixa'] as Item].map((i) => Ligacao(i, atual))}</div>
      </Folha>}
      {rapido && <Folha titulo="Adicionar rápido" fechar={() => setRapido(false)}><Frase foco aoGuardar={() => setRapido(false)} /></Folha>}
    </>
  )
}
