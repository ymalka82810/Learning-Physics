import '@fontsource-variable/playpen-sans-hebrew'
import '@fontsource-variable/rubik'
import { createRoot } from 'react-dom/client'
import { SessionProvider } from './account/session'
import { App } from './App'
import './app.css'
import { preloadSkins } from './engine/vehicles'
import { startFocus } from './focus/focus'
import { startSplash } from './nerdy/splash'
import { startRouter } from './shared/router'
import { startTheme } from './shared/theme'

startRouter()
startTheme()
startFocus()
startSplash()
// אחרי שהמסך הראשון כבר על המסך, כדי לא לעכב אותו
window.addEventListener('load', preloadSkins)

createRoot(document.getElementById('root')!).render(
  <SessionProvider>
    <App />
  </SessionProvider>,
)
