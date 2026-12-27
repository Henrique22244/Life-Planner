import { useState } from 'react'
import { hoje } from '../base/datas'
import type { Livro } from '../base/tipos'
import { Icone } from '../ui/icones'
import { Cabeca, Cartao, useVivos, Vazio } from '../ui/ui'
import { Capa, EditarLivro, Lombada, Progresso, VerLivro } from './Livro'
import { porAno } from './regras'
import './estante.css'

const livrosTexto = (n: number) => `${n} ${n === 1 ? 'livro' : 'livros'}`

export function Estante() {
  const livros = useVivos('livros')
  const [novo, setNovo] = useState(false)
  const [ver, setVer] = useState('')
  const [arrumado, setArrumado] = useState('')
  const ano = hoje().slice(0, 4)
  const aLer = livros.filter((l) => l.estado === 'A ler').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const porLer = livros.filter((l) => l.estado === 'Por ler').sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt'))
  const anos = porAno(livros)
  // Os que se estão a ler encostam-se ao fim da prateleira deste ano.
  if (aLer.length && anos[0]?.[0] !== ano) anos.unshift([ano, []])
  const lidosEsteAno = anos.find(([a]) => a === ano)?.[1].length ?? 0
  const aberto = livros.find((l) => l.id === ver)
  const terminado = (id: string) => { setVer(''); setArrumado(id) }
  const Prateleira = (titulo: string, ls: Livro[], nota: string) => (
    <section key={titulo} className="prateleira">
      <header><h2>{titulo}</h2><span className="nota">{nota}</span></header>
      <ul>{ls.map((l, i) => <Lombada key={l.id} livro={l} i={i} novo={l.id === arrumado} abrir={() => setVer(l.id)} />)}</ul>
    </section>
  )
  return (
    <>
      <Cabeca titulo="Estante" sub={livros.length ? `${livrosTexto(lidosEsteAno)} este ano${aLer.length ? `, ${aLer.length} a meio` : ''}` : undefined}>
        <button className="bt ouro" onClick={() => setNovo(true)}><Icone nome="mais" />Livro</button>
      </Cabeca>
      {!livros.length && <Cartao><Vazio desenho="livros" texto="A estante está à espera do primeiro livro. Só o título é obrigatório."><button className="bt" onClick={() => setNovo(true)}>Juntar um livro</button></Vazio></Cartao>}
      {aLer.length > 0 && <div className="grelha g2" style={{ marginBottom: 16 }}>{aLer.map((l) => (
        <Cartao key={l.id} className="a-ler" area="planeador">
          <button aria-label={`Abrir ${l.titulo}`} onClick={() => setVer(l.id)}><Capa livro={l} /></button>
          <div className="pilha"><div><p className="nota">A ler</p><p className="titulo-livro">{l.titulo}</p><p className="nota">{l.autor}</p></div><Progresso livro={l} terminado={() => terminado(l.id)} /></div>
        </Cartao>
      ))}</div>}
      {livros.length > 0 && <div className="movel">
        {anos.map(([a, ls]) => Prateleira(a, a === ano ? [...ls, ...aLer] : ls, livrosTexto(ls.length)))}
        {porLer.length > 0 && Prateleira('Por ler', porLer, livrosTexto(porLer.length))}
      </div>}
      {novo && <EditarLivro livro={{}} fechar={() => setNovo(false)} />}
      {aberto && <VerLivro livro={aberto} fechar={() => setVer('')} terminado={() => terminado(aberto.id)} />}
    </>
  )
}

/** Prateleira pequena para o diário: o que se está a ler e os últimos lidos. */
export function EstantePequena() {
  const livros = useVivos('livros')
  const [ver, setVer] = useState('')
  const aLer = livros.filter((l) => l.estado === 'A ler')
  const mostrar = [...porAno(livros).reverse().flatMap(([, ls]) => ls).slice(-8), ...aLer]
  const aberto = livros.find((l) => l.id === ver)
  return (
    <Cartao titulo="Estante" icone="livro" area="planeador" lado={<a className="nota" href="#/estante">Abrir</a>}>
      {mostrar.length
        ? <div className="movel pequeno"><section className="prateleira"><ul>{mostrar.map((l, i) => <Lombada key={l.id} livro={l} i={i} abrir={() => setVer(l.id)} />)}</ul></section></div>
        : <Vazio desenho="livros" texto="Os livros que juntares à estante aparecem aqui."><a className="bt mini" href="#/estante">Juntar um livro</a></Vazio>}
      {aberto && <VerLivro livro={aberto} fechar={() => setVer('')} terminado={() => setVer('')} />}
    </Cartao>
  )
}
