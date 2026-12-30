import { Component, useEffect, useState, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { adiantarHistorico } from './base/historico'
import { manterSincronizado } from './base/nuvem'
import { Definicoes } from './definicoes/Definicoes'
import { Estante } from './estante/Estante'
import { manterCotacoes } from './financas/cotacoes'
import { Financas } from './financas/Financas'
import { lancarFixas } from './financas/recorrentes'
import { Inicio } from './inicio/Inicio'
import { Planeador } from './planeador/Planeador'
import { juntarHabitosNovos } from './saude/habitosNovos'
import { PaginaHabitos } from './saude/PaginaHabitos'
import { Saude } from './saude/Saude'
import { Trinco } from './Trinco'
import { Menu } from './ui/Menu'
import { Toast, useRota } from './ui/ui'
import { Viagens } from './viagens/Viagens'
import { Ano } from './vida/Ano'
import { Diario } from './vida/Diario'
import { Vida } from './vida/Vida'

const BLOQUEAR_APOS = 5 * 60_000

class Seguranca extends Component<{ children: ReactNode }, { erro: Error | null }> {
  state = { erro: null as Error | null }
  static getDerivedStateFromError(erro: Error) { return { erro } }
  render() {
    if (!this.state.erro) return this.props.children
    return <div className="cartao pilha" role="alert"><h2>Este ecrã falhou</h2><p className="nota">Os teus dados continuam guardados. {this.state.erro.message}</p><button className="bt ouro" onClick={() => { location.hash = '#/'; location.reload() }}>Voltar ao início</button></div>
  }
}

function Atualizacao() {
  const { needRefresh: [ha], updateServiceWorker } = useRegisterSW()
  return ha ? <div className="aviso"><span>Há uma versão nova da app.</span><button className="bt mini" onClick={() => updateServiceWorker(true)}>Atualizar</button></div> : null
}

export function App() {
  const [aberta, setAberta] = useState(false)
  const [area = '', secao] = useRota()
  useEffect(() => { navigator.storage?.persist?.(); adiantarHistorico() }, [])
  useEffect(() => {
    let saida = 0
    const mudou = () => {
      if (document.hidden) saida = Date.now()
      else if (saida && Date.now() - saida > BLOQUEAR_APOS) setAberta(false)
    }
    document.addEventListener('visibilitychange', mudou)
    return () => document.removeEventListener('visibilitychange', mudou)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [area, secao])
  useEffect(() => { if (aberta) { lancarFixas(); juntarHabitosNovos(); return manterSincronizado() } }, [aberta])
  useEffect(() => { if (aberta) return manterCotacoes() }, [aberta])
  if (!aberta) return <Trinco abrir={() => setAberta(true)} />
  return (
    <div className="app" data-area={area || 'planeador'}>
      <Menu area={area} secao={secao} />
      <main className="conteudo">
        <Atualizacao />
        <Seguranca key={`${area}/${secao}`}>
          {area === '' && <Inicio />}
          {area === 'planeador' && <Planeador secao={secao} />}
          {area === 'saude' && <Saude secao={secao} />}
          {area === 'financas' && <Financas secao={secao} />}
          {area === 'viagens' && <Viagens id={secao} />}
          {area === 'habitos' && <PaginaHabitos />}
          {area === 'diario' && <Diario />}
          {area === 'estante' && <Estante />}
          {area === 'ano' && <Ano />}
          {area === 'vida' && <Vida />}
          {area === 'definicoes' && <Definicoes />}
        </Seguranca>
      </main>
      <Toast />
    </div>
  )
}
