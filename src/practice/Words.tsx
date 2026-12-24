import type { Question } from '../questions/types'
import { said } from '../shared/notation'
import { Say } from '../tasks/chain/ui'

/** טקסט ששייך לשאלה: נוסח, רמז או שורה בפתרון. בשאלה של מורה ובשאלה מתגלגלת הכמויות נשארות משמאל לימין ולא נשברות בין שורות */
export function Words({ question, text }: { question: Question; text: string }) {
  if (question.templateId === 'own') return <Say own text={text} />
  return question.judge ? <Say text={text} /> : <>{said(text)}</>
}

/** הנוסח של השאלה */
export const Ask = ({ question, text = question.text }: { question: Question; text?: string }) => (
  <p className="ask">{question.templateId === 'own' || question.judge ? <Words question={question} text={text} /> : text}</p>
)
