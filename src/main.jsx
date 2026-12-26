import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/arima/index.css'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource/la-belle-aurore/latin-400.css'
import '@fontsource-variable/hanken-grotesk/index.css'
import './styles/index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
