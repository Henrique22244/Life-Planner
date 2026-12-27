import { useEffect, useState } from 'react'
import { db } from './base/db'
import { guardarPin, pinCerto, temPin } from './base/pin'
import { Icone } from './ui/icones'

const DIGITOS = 4

function Teclado({ titulo, erro, completo }: { titulo: string; erro: string; completo: (pin: string) => void }) {
  const [pin, setPin] = useState('')
  const juntar = (d: string) => {
    if (pin.length >= DIGITOS) return
    const novo = pin + d
    setPin(novo)
    if (novo.length === DIGITOS) { completo(novo); setTimeout(() => setPin(''), 180) }
  }
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) juntar(e.key)
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  return (
    <>
      <div><h2 style={{ fontSize: 'var(--t4)' }}>{titulo}</h2><p className="erro" role="alert" style={{ minHeight: 22, marginTop: 8 }}>{erro}</p></div>
      <div className="pontos" role="img" aria-label={`${pin.length} de ${DIGITOS} algarismos`}>{Array.from({ length: DIGITOS }, (_, i) => <i key={i} className={i < pin.length ? 'cheio' : ''} />)}</div>
      <div className="teclado">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button type="button" key={d} onClick={() => juntar(d)}>{d}</button>)}
        <span /><button type="button" onClick={() => juntar('0')}>0</button><button type="button" aria-label="Apagar algarismo" onClick={() => setPin(pin.slice(0, -1))}><Icone nome="apagar" tamanho={26} /></button>
      </div>
    </>
  )
}

export function CriarPin({ feito }: { feito: () => void }) {
  const [primeiro, setPrimeiro] = useState('')
  const [erro, setErro] = useState('')
  return (
    <div className="pin-dentro">
      <Teclado titulo={primeiro ? 'Repete o PIN' : 'Escolhe um PIN de 4 algarismos'} erro={erro} completo={async (p) => {
        if (!primeiro) { setErro(''); return setPrimeiro(p) }
        if (p !== primeiro) { setPrimeiro(''); return setErro('Os dois não são iguais. Tenta outra vez.') }
        await guardarPin(p)
        feito()
      }} />
    </div>
  )
}

export function Trinco({ abrir }: { abrir: () => void }) {
  const [novo] = useState(() => !temPin())
  const [erro, setErro] = useState('')
  const [falhas, setFalhas] = useState(0)
  const [esqueci, setEsqueci] = useState(0)
  if (novo) return <main className="trinco"><img src="./icone.svg" width="64" height="64" alt="" /><CriarPin feito={abrir} /></main>
  return (
    <main className="trinco">
      <img src="./icone.svg" width="64" height="64" alt="" />
      <Teclado titulo="Escreve o PIN" erro={erro} completo={async (p) => {
        // Depois de 3 erros, cada tentativa demora mais.
        if (falhas >= 3) await new Promise((r) => setTimeout(r, Math.min(10_000, 1000 * (falhas - 2))))
        if (await pinCerto(p)) return abrir()
        setFalhas(falhas + 1)
        setErro('PIN errado.')
      }} />
      {falhas >= 3 && (esqueci === 0 ? <button className="nota" onClick={() => setEsqueci(1)}>Esqueci-me do PIN</button> : (
        <div className="pilha" style={{ maxWidth: 320 }}>
          <p className="nota">O PIN não se recupera. Podes apagar os dados deste aparelho e importar o último ficheiro que exportaste. O que não exportaste perde-se.</p>
          <button className="bt perigo" onClick={async () => { if (esqueci === 1) return setEsqueci(2); await db.delete(); localStorage.clear(); location.reload() }}>{esqueci === 1 ? 'Apagar os dados deste aparelho' : 'Confirmar: apagar tudo'}</button>
        </div>
      ))}
    </main>
  )
}
