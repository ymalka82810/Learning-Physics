import '@fontsource-variable/rubik'
import { createRoot } from 'react-dom/client'
import { SessionProvider } from './account/session'
import { App } from './App'
import './app.css'
import { startAtTop } from './shared/router'

startAtTop()

createRoot(document.getElementById('root')!).render(
  <SessionProvider>
    <App />
  </SessionProvider>,
)
