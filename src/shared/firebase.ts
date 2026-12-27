import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

/** npm run dev:local עובד מול מסד נתונים מקומי, בלי לגעת בנתונים האמיתיים. */
export const LOCAL = import.meta.env.VITE_LOCAL === '1'

/**
 * הכתובת שדרכה עוברת הכניסה עם גוגל. באתר שב־Firebase היא האתר עצמו, כי דפדפן שמפריד בין אתרים
 * מאבד את מצב הכניסה בדרך (״missing initial state״). הכתובת חייבת להיות רשומה אצל גוגל: docs/SETUP.md
 */
export const authDomainFor = (host: string) => (host === 'f-equals-ma.web.app' ? host : 'learning-physics-553f7.firebaseapp.com')

// הפרטים האלה גלויים לכל מי שפותח את האתר. מי שמגן על הנתונים הם הכללים ב־firestore.rules.
const app = initializeApp({
  apiKey: 'AIzaSyDEriFLpkYsuYR8Bb6whkQ2VOFF7mwSJws',
  authDomain: authDomainFor(globalThis.location?.hostname ?? ''),
  projectId: LOCAL ? 'demo-learning-physics' : 'learning-physics-553f7',
  storageBucket: 'learning-physics-553f7.firebasestorage.app',
  messagingSenderId: '183528949238',
  appId: '1:183528949238:web:d44d5138aabc5da23bf3d7',
})

export const auth = getAuth(app)
auth.languageCode = 'he'
export const db = getFirestore(app)

if (LOCAL) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
