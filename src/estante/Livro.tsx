import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type CSSProperties, type FormEvent } from 'react'
import { dataCompleta, hoje } from '../base/datas'
import { alterar, apagar, criar, db } from '../base/db'
import { lerNumero } from '../base/numeros'
import type { Livro } from '../base/tipos'
import { amostra } from '../ui/Escolha'
import { Icone } from '../ui/icones'
import { avisar, Barra, Folha, Formulario } from '../ui/ui'
import { reduzir } from '../viagens/Fotos'
import { lidoEntre, lombada, marcarPagina, terminar } from './regras'

const CORES = [['', 'Automática'], ['azul', 'Azul'], ['terra', 'Terracota'], ['lilas', 'Lilás'], ['verde', 'Verde'], ['sol', 'Amarelo'], ['rosa', 'Rosa'], ['menta', 'Menta'], ['ameixa', 'Ameixa']] as const
const NOTAS = [['0', 'Sem nota'], ['5', '5 de 5'], ['4', '4 de 5'], ['3', '3 de 5'], ['2', '2 de 5'], ['1', '1 de 5']] as const
const NOVO = { titulo: '', autor: '', paginas: null, pagina: 0, estado: 'Lido', inicio: '', fim: hoje(), nota: 0, resumo: '', frase: '', cor: '' }

/** A fotografia da capa vive na tabela das fotos, para seguir a escolha de exportar com ou sem imagens. */
const useCapa = (livroId: string) => useLiveQuery(() => db.fotos.where('viagemId').equals(livroId).filter((f) => !f.deletedAt).first(), [livroId])

export function Capa({ livro }: { livro: Livro }) {
  const foto = useCapa(livro.id)
  const { cor, faixa } = lombada(livro)
  return (
    <div className="capa-livro" data-cor={cor} data-faixa={faixa}>
      {foto ? <img src={foto.imagem} alt={`Capa de ${livro.titulo}`} /> : <><strong>{livro.titulo}</strong><span>{livro.autor}</span></>}
    </div>
  )
}

export function Lombada({ livro, i, abrir, novo }: { livro: Livro; i: number; abrir: () => void; novo?: boolean }) {
  const { largura, altura, cor, faixa } = lombada(livro)
  const aLer = livro.estado === 'A ler'
  return (
    <li className="lugar" data-a-ler={aLer || undefined}>
      <button className="lombada" data-cor={cor} data-faixa={faixa} data-novo={novo || undefined} data-longo={livro.titulo.length > 16 || undefined} style={{ width: largura, height: altura, '--i': Math.min(i, 14) } as CSSProperties}
        aria-label={`${livro.titulo}${livro.autor && `, ${livro.autor}`}${aLer ? ', a ler' : ''}`} title={livro.titulo} onClick={abrir}><span>{livro.titulo}</span></button>
    </li>
  )
}

export function EditarLivro({ livro, fechar }: { livro: Partial<Livro>; fechar: () => void }) {
  const id = livro.id
  return (
    <Folha titulo={id ? 'Editar livro' : 'Novo livro'} fechar={fechar}>
      <Formulario inicial={{ ...NOVO, ...livro }} campos={[
        { n: 'titulo', r: 'Título', obrig: true }, { n: 'autor', r: 'Autor' },
        { n: 'estado', r: 'Estado', t: 'escolha', op: ['Lido', 'A ler', 'Por ler'], meio: true }, { n: 'paginas', r: 'Páginas', t: 'numero', meio: true },
        { n: 'inicio', r: 'Comecei em', t: 'data', meio: true }, { n: 'fim', r: 'Acabei em', t: 'data', meio: true },
        { n: 'nota', r: 'Nota', t: 'escolha', op: NOTAS, meio: true }, { n: 'cor', r: 'Cor da lombada', t: 'escolha', op: CORES, desenho: amostra, meio: true },
        { n: 'resumo', r: 'Resumo breve', t: 'area' }, { n: 'frase', r: 'Frase favorita', t: 'area' },
      ]} gravar={(v) => {
        const lido = v.estado === 'Lido'
        const paginas = v.paginas === null ? null : Math.max(1, Math.round(v.paginas as number))
        const dados = { ...v, paginas, pagina: lido ? paginas ?? 0 : v.estado === 'Por ler' ? 0 : Math.min(livro.pagina ?? 0, paginas ?? Infinity), nota: Number(v.nota), fim: lido ? v.fim || hoje() : '' } as unknown as Livro
        if (lido && dados.inicio > dados.fim) throw new Error('O dia em que acabaste não pode ser antes do dia em que começaste.')
        return id ? alterar('livros', id, dados) : criar('livros', dados)
      }} apagar={id ? async () => {
        for (const f of await db.fotos.where('viagemId').equals(id).toArray()) await apagar('fotos', f.id)
        await apagar('livros', id)
      } : undefined} />
    </Folha>
  )
}

/** Em que página se vai. «Terminei» arruma o livro na estante. */
export function Progresso({ livro, terminado }: { livro: Livro; terminado?: () => void }) {
  const [erro, setErro] = useState('')
  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const n = lerNumero(String(new FormData(e.currentTarget).get('pagina')))
    if (n === null || n < 0) return setErro('Escreve o número da página.')
    if (livro.paginas && n > livro.paginas) return setErro(`O livro tem ${livro.paginas} páginas.`)
    setErro('')
    await marcarPagina(livro.id, n)
    avisar('Página guardada')
  }
  return (
    <div className="pilha">
      {livro.paginas && <><Barra valor={lidoEntre(livro)} /><p className="nota numero">Página {livro.pagina} de {livro.paginas}, {Math.round(lidoEntre(livro) * 100)} %</p></>}
      <form className="pagina-atual" onSubmit={guardar} noValidate>
        <input key={livro.pagina} name="pagina" className="entrada" inputMode="numeric" autoComplete="off" aria-label={`Página em que vais em ${livro.titulo}`} defaultValue={livro.pagina || ''} placeholder="Página" />
        <button className="bt">Guardar</button>
        <button type="button" className="bt ouro" onClick={async () => { await terminar(livro.id); avisar('Livro terminado'); terminado?.() }}>Terminei</button>
      </form>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  )
}

export function VerLivro({ livro, fechar, terminado }: { livro: Livro; fechar: () => void; terminado: () => void }) {
  const [editar, setEditar] = useState(false)
  const foto = useCapa(livro.id)
  const datas = livro.estado === 'Lido' ? `Lido ${livro.inicio && livro.inicio !== livro.fim ? `de ${dataCompleta(livro.inicio)} a` : 'em'} ${dataCompleta(livro.fim)}` : livro.estado
  async function porFoto(f?: File) {
    if (!f) return
    try {
      const imagem = await reduzir(f)
      if (foto) await alterar('fotos', foto.id, { imagem })
      else await criar('fotos', { viagemId: livro.id, legenda: '', imagem })
    } catch { avisar('Não foi possível guardar a fotografia.') }
  }
  return (
    <Folha titulo="Livro" fechar={fechar} larga>
      <div className="ficha-livro">
        <Capa livro={livro} />
        <div className="pilha">
          <div><h1>{livro.titulo}</h1>{livro.autor && <p className="nota">{livro.autor}</p>}</div>
          <p className="nota">{[datas, livro.paginas && `${livro.paginas} páginas`].filter(Boolean).join(' · ')}</p>
          {livro.nota > 0 && <div className="nota-livro" role="img" aria-label={`Nota ${livro.nota} de 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= livro.nota ? 'cheia' : ''} />)}</div>}
          {livro.estado === 'A ler' && <Progresso livro={livro} terminado={terminado} />}
          {livro.estado === 'Por ler' && <div><button className="bt ouro" onClick={() => alterar('livros', livro.id, { estado: 'A ler', inicio: hoje() })}>Começar a ler</button></div>}
          {livro.resumo && <p className="resumo">{livro.resumo}</p>}
          {livro.frase && <blockquote>{livro.frase}</blockquote>}
          <div className="acoes">
            <button className="bt mini" onClick={() => setEditar(true)}>Editar</button>
            <label className="bt mini" style={{ cursor: 'pointer' }}><Icone nome="foto" tamanho={16} />{foto ? 'Trocar capa' : 'Fotografar capa'}<input type="file" accept="image/*" hidden onChange={(e) => { porFoto(e.target.files?.[0]); e.target.value = '' }} /></label>
            {foto && <button className="bt mini" onClick={() => apagar('fotos', foto.id)}>Tirar fotografia</button>}
          </div>
        </div>
      </div>
      {editar && <EditarLivro livro={livro} fechar={() => setEditar(false)} />}
    </Folha>
  )
}
