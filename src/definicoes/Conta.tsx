import { useState } from 'react'
import { apagarConta, criarConta, entrar, recomecar, reporPalavra, sair, sincronizar, useConta, voltarATentar } from '../base/nuvem'
import { avisar, Cartao, Folha, Formulario } from '../ui/ui'

const EMAIL = { n: 'email', r: 'Email', t: 'email', obrig: true } as const
const quando = (t: number) => new Date(t).toLocaleString('pt-PT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export function Conta() {
  const { conta, ocupado, erro } = useConta()
  const [aberto, setAberto] = useState<'' | 'entrar' | 'criar' | 'repor' | 'sair' | 'apagar' | 'recomecar'>('')
  const fechar = () => setAberto('')
  const email = conta?.email ?? ''
  const pronta = !!conta?.sessao && !!conta.chave
  return (
    <Cartao titulo="Conta">
      {!conta && <p className="nota">Entra com a mesma conta no computador e no telemóvel e os dados passam sozinhos. Sem internet, tudo continua a funcionar.</p>}
      {conta && <p className="nota" style={{ overflowWrap: 'anywhere' }}>{email}. {!conta.sessao ? 'A sessão terminou.' : conta.fechado ? 'Os dados na nuvem ainda estão fechados com a palavra-passe antiga. Entra com a nova num aparelho que já sincronizava e depois tenta outra vez aqui.' : !conta.chave ? 'Falta acabar de ligar este aparelho.' : ocupado ? 'A sincronizar…' : conta.ultima ? `Sincronizado a ${quando(conta.ultima)}.` : 'Ainda não sincronizou.'}</p>}
      {erro && <p className="erro" role="alert" style={{ marginTop: 8 }}>{erro}</p>}
      <div className="acoes" style={{ marginTop: 16 }}>
        {!conta && <><button className="bt ouro" onClick={() => setAberto('entrar')}>Entrar</button><button className="bt" onClick={() => setAberto('criar')}>Criar conta</button></>}
        {conta && !conta.sessao && <button className="bt ouro" onClick={() => setAberto('entrar')}>Voltar a entrar</button>}
        {conta?.sessao && !conta.chave && <button className="bt ouro" onClick={() => void voltarATentar()}>Tentar outra vez</button>}
        {conta?.sessao && conta.fechado && <button className="bt" onClick={() => setAberto('recomecar')}>Não tenho outro aparelho</button>}
        {pronta && <button className="bt ouro" disabled={ocupado} onClick={() => void sincronizar()}>Sincronizar agora</button>}
        {conta && <button className="bt" onClick={() => setAberto('sair')}>Sair</button>}
      </div>

      {aberto === 'entrar' && <Folha titulo="Entrar" fechar={fechar}>
        <Formulario key="entrar" inicial={{ email }} campos={[EMAIL, { n: 'palavra', r: 'Palavra-passe', t: 'palavra', obrig: true }]} botao="Entrar" gravar={(v) => entrar(String(v.email), String(v.palavra))} />
        <button className="bt largo" style={{ marginTop: 12 }} onClick={() => setAberto('repor')}>Esqueci-me da palavra-passe</button>
      </Folha>}
      {aberto === 'criar' && <Folha titulo="Criar conta" fechar={fechar}>
        <p className="nota" style={{ marginBottom: 16 }}>Os dados saem daqui cifrados e só a tua palavra-passe os abre. Guarda-a num sítio seguro.</p>
        <Formulario inicial={{}} campos={[EMAIL, { n: 'palavra', r: 'Palavra-passe, 8 caracteres ou mais', t: 'palavra-nova', obrig: true }, { n: 'repetida', r: 'Repete a palavra-passe', t: 'palavra-nova', obrig: true }]} botao="Criar conta" gravar={(v) => {
          if (v.palavra !== v.repetida) throw new Error('As duas palavras-passe não são iguais.')
          return criarConta(String(v.email), String(v.palavra))
        }} />
      </Folha>}
      {aberto === 'repor' && <Folha titulo="Repor a palavra-passe" fechar={fechar}>
        <p className="nota" style={{ marginBottom: 16 }}>Recebes um email para escolher outra. Depois entra primeiro num aparelho que já sincronizava: é ele que volta a abrir os teus dados.</p>
        <Formulario key="repor" inicial={{ email }} campos={[EMAIL]} botao="Enviar email" gravar={async (v) => { await reporPalavra(String(v.email)); avisar('Vê o teu email') }} />
      </Folha>}
      {aberto === 'recomecar' && <Folha titulo="Recomeçar a nuvem" fechar={fechar}>
        <p className="nota" style={{ marginBottom: 16 }}>Apaga o que está na nuvem e envia o que há neste aparelho. O que só estava na nuvem perde-se e não se recupera.</p>
        <Formulario inicial={{}} campos={[]} botao="Apagar a nuvem e recomeçar" gravar={recomecar} />
      </Folha>}
      {aberto === 'sair' && <Folha titulo="Sair da conta" fechar={fechar}>
        <p className="nota" style={{ marginBottom: 16 }}>Este aparelho deixa de sincronizar. Os dados ficam aqui e na nuvem.</p>
        <Formulario inicial={{}} campos={[]} botao="Sair" gravar={sair} />
        <button className="bt perigo largo" style={{ marginTop: 12 }} onClick={() => setAberto('apagar')}>Apagar a conta</button>
      </Folha>}
      {aberto === 'apagar' && <Folha titulo="Apagar a conta" fechar={fechar}>
        <p className="nota" style={{ marginBottom: 16 }}>Apaga a conta e tudo o que está na nuvem, sem volta. Os dados deste aparelho ficam.</p>
        <Formulario inicial={{}} campos={[{ n: 'palavra', r: 'Palavra-passe', t: 'palavra', obrig: true }]} botao="Apagar para sempre" gravar={async (v) => { await apagarConta(String(v.palavra)); avisar('Conta apagada') }} />
      </Folha>}
    </Cartao>
  )
}
