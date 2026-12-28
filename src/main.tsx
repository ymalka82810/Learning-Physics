import './shared/storage'
import '@fontsource-variable/playpen-sans-hebrew'
import '@fontsource-variable/rubik'
import '@fontsource/comic-relief/greek-400.css'
import '@fontsource/comic-relief/greek-700.css'
import { createRoot } from 'react-dom/client'
import { SessionProvider } from './account/session'
import { App } from './App'
import './app.css'
import './shared/desktop.css'
import { preloadSkins } from './engine/vehicles'
import { startFocus } from './focus/fullscreen'
import { startSplash } from './nerdy/splash'
import { startPush } from './push/push'
import { startGravity } from './shared/gravity'
import { startKeyboardRoom } from './shared/keyboardRoom'
import { startRouter } from './shared/router'
import { NewVersion } from './shared/NewVersion'
import { ScreenWait } from './shared/screenReady'
import { startTheme } from './shared/theme'

startRouter()
startTheme()
startGravity()
startFocus()
startKeyboardRoom()
startSplash()
startPush()
// אחרי שהמסך הראשון כבר על המסך, כדי לא לעכב אותו
window.addEventListener('load', preloadSkins)

createRoot(document.getElementById('root')!).render(
  <SessionProvider>
    <App />
    <ScreenWait />
    <NewVersion />
  </SessionProvider>,
)
