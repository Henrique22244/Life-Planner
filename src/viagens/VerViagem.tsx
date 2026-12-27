import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { dataCompleta, dataLonga, faltam, hoje } from '../base/datas'
import { alterar, apagar, criar, db } from '../base/db'
import { eur, soma } from '../base/numeros'
import type { ItemViagem, Viagem } from '../base/tipos'
import { porCategoria } from '../financas/calculo'
import { DespesaRapida, ListaMovimentos } from '../financas/Movimentos'
import { BarrasH } from '../ui/graficos'
import { Icone } from '../ui/icones'
import { Barra, Cabeca, Cartao, Folha, Formulario, useVivos, Visto } from '../ui/ui'
import { EditarViagem } from './EditarViagem'
import { Fotos } from './Fotos'
import { diasDaViagem, foiVisitada, lerPlano } from './regras'

function JuntarPlano({ viagem, data, fechar }: { viagem: Viagem; data: string; fechar: () => void }) {
  const dias = diasDaViagem(viagem)
  return (
    <Folha titulo="Acrescentar ao plano" fechar={fechar}>
      <Formulario inicial={{ data }} botao="Acrescentar" campos={[
        { n: 'data', r: 'Dia', t: 'escolha', op: [...dias.map((d, i) => [d, `Dia ${i + 1} · ${dataLonga(d)}`] as const), ['', 'Sem dia marcado']] },
        { n: 'texto', r: 'Uma atividade por linha. Se tiver hora, escreve-a no início.', t: 'area', obrig: true, dica: '09:30 Museu\n13:00 Almoço no centro\nPasseio junto ao rio' },
      ]} gravar={async (v) => {
        const n = Date.now()
        for (const [i, x] of lerPlano(String(v.texto)).entries()) await criar('itensViagem', { viagemId: viagem.id, tipo: 'plano', data: String(v.data), hora: x.hora, texto: x.texto, detalhe: '', feito: false, ordem: n + i })
      }} />
    </Folha>
  )
}

export function VerViagem({ viagem: v }: { viagem: Viagem }) {
  const itens = useLiveQuery(() => db.itensViagem.where('viagemId').equals(v.id).filter((i) => !i.deletedAt).toArray(), [v.id]) ?? []
  const gastos = useVivos('movimentos').filter((m) => m.viagemId === v.id)
  const [editar, setEditar] = useState(false)
  const [juntar, setJuntar] = useState<string | null>(null)
  const [item, setItem] = useState<ItemViagem | null>(null)
  const [despesa, setDespesa] = useState(false)
  const [levar, setLevar] = useState('')
  const total = soma(gastos, (m) => m.valor)
  const categorias = porCategoria(gastos)
  const dias = diasDaViagem(v)
  const plano = itens.filter((i) => i.tipo === 'plano').sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99') || a.ordem - b.ordem)
  const mala = itens.filter((i) => i.tipo === 'levar').sort((a, b) => a.ordem - b.ordem)
  const grupos = [...dias.map((d, i) => ({ d, nome: `Dia ${i + 1}`, sub: dataLonga(d), is: plano.filter((x) => x.data === d) })),
    { d: '', nome: 'Sem dia marcado', sub: '', is: plano.filter((x) => !dias.includes(x.data)) }].filter((g) => g.d || g.is.length || !dias.length)
  const datas = v.inicio ? `${dataCompleta(v.inicio)}${v.fim && v.fim !== v.inicio ? ` a ${dataCompleta(v.fim)}` : ''}${v.inicio >= hoje() ? `, ${faltam(v.inicio)}` : ''}` : 'Sem data'
  return (
    <>
      <a className="nota linha" href="#/viagens" style={{ gap: 4, marginBottom: 10 }}><Icone nome="esquerda" tamanho={16} />Viagens</a>
      <Cabeca titulo={v.nome} sub={`${v.cidades.map((c) => c.nome).join(', ')} · ${datas}`}><button className="bt" onClick={() => setEditar(true)}>Editar</button><button className="bt ouro" onClick={() => setJuntar(dias.includes(hoje()) ? hoje() : (dias[0] ?? ''))}><Icone nome="mais" />Plano</button></Cabeca>
      <div className="grelha g21">
        <Cartao titulo="Plano dia a dia">
          <div className="pilha" style={{ gap: 20 }}>{grupos.map((g) => (
            <section key={g.d}>
              <div className="linha entre" style={{ marginBottom: 4 }}><div><strong>{g.nome}</strong> <span className="nota">{g.sub}</span></div><button className="bt mini icone" aria-label={`Acrescentar em ${g.nome}`} onClick={() => setJuntar(g.d)}><Icone nome="mais" tamanho={16} /></button></div>
              {g.is.length ? <ul className="lista">{g.is.map((i) => <li key={i.id}><Visto feito={i.feito} rotulo={i.texto} mudar={() => alterar('itensViagem', i.id, { feito: !i.feito })} />
                <button className="toque" onClick={() => setItem(i)}><strong className={i.feito ? 'feito' : ''}>{i.hora && <span className="numero" style={{ color: 'var(--texto2)' }}>{i.hora} </span>}{i.texto}</strong>{i.detalhe && <span>{i.detalhe}</span>}</button></li>)}</ul> : <p className="nota fraco">Sem plano. Toca em + para acrescentar.</p>}
            </section>
          ))}</div>
        </Cartao>
        <div className="lado">
          {(v.alojamento || v.transporte || v.notas) && <Cartao titulo="Detalhes"><div className="pilha">{v.alojamento && <p><span className="nota">Alojamento</span><br />{v.alojamento}</p>}{v.transporte && <p><span className="nota">Transporte</span><br />{v.transporte}</p>}{v.notas && <p style={{ whiteSpace: 'pre-wrap' }}>{v.notas}</p>}</div></Cartao>}
          <Cartao titulo="Custos" icone="financas" lado={<button className="bt mini" onClick={() => setDespesa(true)}>+ Despesa</button>}>
            <p className="valor">{eur(total)}{v.orcamento > 0 && <small> de {eur(v.orcamento, 0)}</small>}</p>
            {v.orcamento > 0 && <div style={{ margin: '12px 0' }}><Barra valor={total / v.orcamento} cor={total > v.orcamento ? 'var(--mau)' : undefined} />{total > v.orcamento && <p className="mau nota" style={{ marginTop: 6 }}>{eur(total - v.orcamento)} acima do orçamento</p>}</div>}
            {categorias.length > 1 && <div style={{ margin: '14px 0' }}><BarrasH itens={categorias} formato={(x) => eur(x)} /></div>}
            <ListaMovimentos movs={gastos} vazio="As despesas daqui aparecem também nas finanças." />
          </Cartao>
          <Cartao titulo="O que levar" lado={mala.length > 0 && <span className="nota">{mala.filter((m) => m.feito).length} de {mala.length}</span>}>
            <ul className="lista">{mala.map((i) => <li key={i.id}><Visto feito={i.feito} rotulo={i.texto} mudar={() => alterar('itensViagem', i.id, { feito: !i.feito })} /><span className={`cresce ${i.feito ? 'feito' : ''}`}>{i.texto}</span><button className="bt mini icone" aria-label={`Apagar ${i.texto}`} onClick={() => apagar('itensViagem', i.id)}><Icone nome="fechar" tamanho={15} /></button></li>)}</ul>
            <form className="linha" style={{ marginTop: 10 }} onSubmit={async (e) => { e.preventDefault(); if (!levar.trim()) return; setLevar(''); await criar('itensViagem', { viagemId: v.id, tipo: 'levar', data: '', hora: '', texto: levar.trim(), detalhe: '', feito: false, ordem: Date.now() }) }}>
              <input className="entrada" value={levar} placeholder="Juntar à lista" aria-label="Juntar à lista" onChange={(e) => setLevar(e.target.value)} /><button className="bt icone" aria-label="Juntar"><Icone nome="mais" /></button></form>
          </Cartao>
        </div>
      </div>
      <div style={{ marginTop: 16 }}><Fotos viagemId={v.id} aceita={foiVisitada(v, hoje())} /></div>
      {editar && <EditarViagem viagem={v} fechar={() => setEditar(false)} />}
      {juntar !== null && <JuntarPlano viagem={v} data={juntar} fechar={() => setJuntar(null)} />}
      {despesa && <DespesaRapida viagemId={v.id} fechar={() => setDespesa(false)} />}
      {item && <Folha titulo="Editar atividade" fechar={() => setItem(null)}><Formulario inicial={{ ...item }} campos={[
        { n: 'texto', r: 'Atividade', obrig: true }, { n: 'data', r: 'Dia', t: 'data', meio: true }, { n: 'hora', r: 'Hora', t: 'hora', meio: true }, { n: 'detalhe', r: 'Detalhes', t: 'area' },
      ]} gravar={(x) => alterar('itensViagem', item.id, x as Partial<ItemViagem>)} apagar={() => apagar('itensViagem', item.id)} /></Folha>}
    </>
  )
}
