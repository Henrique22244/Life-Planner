import corpo from './corpo.json'

/** Nome do músculo no desenho → grupo usado na app. */
const GRUPO: Record<string, string> = {
  chest: 'Peito', obliques: 'Oblíquos', abs: 'Abdominais', biceps: 'Bíceps', triceps: 'Tríceps', 'front-deltoids': 'Ombros', 'back-deltoids': 'Ombros',
  abductors: 'Abdutores', abductor: 'Adutores', quadriceps: 'Quadríceps', calves: 'Gémeos', 'left-soleus': 'Gémeos', 'right-soleus': 'Gémeos', forearm: 'Antebraço',
  trapezius: 'Trapézio', 'upper-back': 'Costas', 'lower-back': 'Lombar', gluteal: 'Glúteos', hamstring: 'Posteriores',
}
const estado = (v: number) => (v >= 0.5 ? 'fatigado' : v > 0 ? 'a recuperar' : 'recuperado')
const cor = (v: number) => (v > 0 ? `color-mix(in oklab, var(--saude) ${Math.round(25 + v * 75)}%, var(--corpo))` : 'var(--corpo)')

const Lado = ({ partes, fadiga, nome, legenda = estado }: { partes: [string, string[]][]; fadiga: Map<string, number>; nome: string; legenda?: (v: number) => string }) => (
  <svg viewBox="0 0 100 200" role="img" aria-label={`Corpo, ${nome}`} style={{ width: '100%', maxHeight: 330 }}>
    {partes.map(([m, pts], i) => {
      const g = GRUPO[m]
      const v = g ? (fadiga.get(g) ?? 0) : 0
      return <g key={i} fill={g ? cor(v) : 'color-mix(in srgb, var(--texto) 9%, var(--sup))'}>{g && <title>{`${g}: ${legenda(v)}`}</title>}{pts.map((p) => <polygon key={p} points={p} />)}</g>
    })}
  </svg>
)

const papel = (v: number) => (v === 1 ? 'principal' : v ? 'secundário' : 'não trabalha')

/** O mesmo desenho, a mostrar os músculos de um exercício. */
export function MusculosTrabalhados({ principal, secundarios }: { principal: string; secundarios: string[] }) {
  const m = new Map([...secundarios.map((s) => [s, 0.35] as const), [principal, 1] as const])
  return (
    <>
      <div className="mosaico2">
        <Lado partes={corpo.frente as [string, string[]][]} fadiga={m} nome="frente" legenda={papel} />
        <Lado partes={corpo.costas as [string, string[]][]} fadiga={m} nome="costas" legenda={papel} />
      </div>
      <div className="legenda"><span><i style={{ background: cor(1) }} />Principal</span><span><i style={{ background: cor(0.35) }} />Secundário</span></div>
    </>
  )
}

const EM_BAIXO = ['Glúteos', 'Quadríceps', 'Posteriores', 'Adutores', 'Abdutores', 'Gémeos']
/** Metade do corpo onde está o músculo principal, em ponto pequeno e sobre branco. */
export function MapaMini({ principal, secundarios }: { principal: string; secundarios: string[] }) {
  const partes = [corpo.frente, corpo.costas].find((l) => l.some(([m]) => GRUPO[m as string] === principal)) as [string, string[]][]
  const pintar = (g?: string) => (g === principal ? '#e23b35' : g && secundarios.includes(g) ? '#f0a29e' : '#cbd2dc')
  return <svg className="mapa-mini" viewBox={EM_BAIXO.includes(principal) ? '0 88 100 112' : '0 0 100 112'}>{partes.map(([m, pts], i) => <g key={i} fill={pintar(GRUPO[m])}>{pts.map((p) => <polygon key={p} points={p} />)}</g>)}</svg>
}

export function Corpo({ fadiga, dias }: { fadiga: Map<string, number>; dias: Map<string, number> }) {
  const cansados = [...fadiga].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
  return (
    <>
      <div className="mosaico2">
        <Lado partes={corpo.frente as [string, string[]][]} fadiga={fadiga} nome="frente" />
        <Lado partes={corpo.costas as [string, string[]][]} fadiga={fadiga} nome="costas" />
      </div>
      <div className="legenda"><span><i style={{ background: 'var(--corpo)' }} />Recuperado</span><span><i style={{ background: cor(0.25) }} />A recuperar</span><span><i style={{ background: cor(1) }} />Fatigado</span></div>
      <p className="nota" style={{ marginTop: 8 }}>{cansados.length ? cansados.slice(0, 5).map(([m, v]) => `${m} ${estado(v)}, pronto em ${dias.get(m)} ${dias.get(m) === 1 ? 'dia' : 'dias'}`).join(' · ') : 'Todos os músculos recuperados.'}</p>
    </>
  )
}
