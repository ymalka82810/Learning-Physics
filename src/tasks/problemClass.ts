/** צבע להודעה בטופס: מה שעוד לא מולא באפור, ומה שלא ייתכן באדום */
export const problemClass = (problem: string) => (/^(ממלאים|כותבים|בוחרים|מקלידים|כתבו|צריך (למלא|לפחות|לכתוב))/.test(problem) ? 'muted' : 'feedback wrong')
