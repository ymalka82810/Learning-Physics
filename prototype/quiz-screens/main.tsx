import '@fontsource-variable/playpen-sans-hebrew'
import '@fontsource-variable/rubik'
import '@fontsource/comic-relief/greek-400.css'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/admin/admin.css'
import '../../src/app.css'
import '../../src/practice/question.css'
import '../../src/shared/pagehead.css'
import '../../src/tasks/builder.css'
import '../../src/tasks/tasks.css'
import { startKeyboardRoom } from '../../src/shared/keyboardRoom'
import { example, solve, type Quiz } from './model'
import './proto.css'
import { newSitting, Student } from './student'
import { Teacher, type TeacherScreen } from './teacher'

startKeyboardRoom()

function App() {
  const [who, setWho] = useState<'teacher' | 'student'>('teacher')
  const [quiz, setQuiz] = useState<Quiz>(() => ({ ...example('motion'), sections: [] }))
  const [screen, setScreen] = useState<TeacherScreen>({ at: 'home' })
  const [sitting, setSitting] = useState(newSitting)
  const go = (s: TeacherScreen) => {
    setScreen(s)
    window.scrollTo(0, 0)
  }
  const show = (next: 'teacher' | 'student') => {
    setWho(next)
    setSitting(newSitting())
    window.scrollTo(0, 0)
  }
  // לתלמיד תמיד יש מבחן: מה שהמורה בנה, או הדוגמה
  const ready = quiz.sections.length > 0 && solveOk(quiz)
  const exam = ready ? quiz : example('motion')
  return (
    <div className="app" data-who={who}>
      <div className="demo-bar">
        <span>הדגמה</span>
        <button type="button" aria-pressed={who === 'teacher'} onClick={() => show('teacher')}>
          מורה
        </button>
        <button type="button" aria-pressed={who === 'student'} onClick={() => show('student')}>
          תלמיד
        </button>
      </div>
      <main>
        {who === 'teacher' ? (
          <Teacher quiz={quiz} setQuiz={setQuiz} screen={screen} go={go} seeAsStudent={() => show('student')} />
        ) : (
          <Student
            quiz={exam}
            sitting={sitting}
            set={(s) => {
              if (s.stage !== sitting.stage || s.at !== sitting.at) window.scrollTo(0, 0)
              setSitting(s)
            }}
            leave={() => show('teacher')}
          />
        )}
      </main>
    </div>
  )
}

const solveOk = (quiz: Quiz) => solve(quiz.start, quiz.sections, quiz.settings.g).every((s) => !s.problem)

document.documentElement.dataset.theme = 'yellow'
document.documentElement.dir = 'rtl'
document.documentElement.lang = 'he'
createRoot(document.getElementById('root')!).render(<App />)
