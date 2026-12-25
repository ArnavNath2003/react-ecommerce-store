import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import AppProviders from './context/AppProviders'
import './index.css'
import { browserStorage } from './lib/storage'
import { createApi } from './services'

const storage = browserStorage()
const api = createApi({ storage })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppProviders api={api} storage={storage}>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
)
