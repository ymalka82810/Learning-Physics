import '@fontsource-variable/playpen-sans-hebrew'
import '@fontsource-variable/rubik'
import { createRoot } from 'react-dom/client'
import { SessionProvider } from './account/session'
import { App } from './App'
import './app.css'
import { startFocus } from './focus/focus'
import { startSplash } from './nerdy/splash'
import { startRouter } from './shared/router'
import { startTheme } from './shared/theme'

startRouter()
startTheme()
startFocus()
startSplash()

createRoot(document.getElementById('root')!).render(
  <SessionProvider>
    <App />
  </SessionProvider>,
)
