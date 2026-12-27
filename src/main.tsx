import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/estilo.css'
import { App } from './App'
import { aplicarTema } from './ui/tema'

aplicarTema()

createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>)
