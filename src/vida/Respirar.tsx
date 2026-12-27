import { useEffect, useState } from 'react'
import { duracao } from '../base/numeros'
import { avisar, Cartao, useAgora } from '../ui/ui'

/** Respiração guiada: 4 s a inspirar, 6 s a expirar. */
export function Respirar() {
  const [fim, setFim] = useState(0)
  const agora = useAgora(fim > 0)
  const falta = Math.max(0, Math.ceil((fim - agora) / 1000))
  useEffect(() => { if (fim > 0 && agora >= fim) { setFim(0); avisar('Respiração concluída') } }, [fim, agora])
  return (
    <Cartao titulo="Respirar" lado={fim > 0 ? <span className="nota numero">{duracao(falta)}</span> : undefined}>
      <div className={`respirar ${fim ? 'ativo' : ''}`} aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ rotate: `${i * 45}deg` }} />)}</div>
      <div className="acoes" style={{ justifyContent: 'center' }}>{fim
        ? <button className="bt" onClick={() => setFim(0)}>Parar</button>
        : [1, 3, 5].map((m) => <button key={m} className="bt" onClick={() => setFim(Date.now() + m * 60_000)}>{m} min</button>)}</div>
    </Cartao>
  )
}
