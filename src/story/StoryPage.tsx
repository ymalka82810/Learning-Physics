const worlds = [
  { name: 'עולם 1: תנועה', levels: ['מהירות קבועה', 'תאוצה', 'נפילה חופשית', 'זריקה אופקית'], event: 'שיירת אספקה' },
  { name: 'עולם 2: כוחות', levels: ['חוקי ניוטון', 'חיכוך ומדרון'], event: 'פינוי כביש הררי' },
  { name: 'עולם 3: אנרגיה ותנע', levels: ['אנרגיה', 'תנע'], event: null },
  { name: 'עולם 4: מעגל וחלל', levels: ['תנועה מעגלית', 'לוויינים'], event: null },
]

export function StoryPage() {
  let number = 0
  return (
    <>
      <h1>סטורי מוד</h1>
      <p>
        <b className="tag">בקרוב</b> כאן יתקדמו רמה אחרי רמה דרך אירועים. בינתיים אפשר{' '}
        <a href="#/practice">לתרגל את הנושאים הפתוחים</a>.
      </p>
      {worlds.map((world) => (
        <section className="world" key={world.name}>
          <h2>{world.name}</h2>
          <ol className="path">
            {world.levels.map((level) => (
              <li key={level}>
                <span className="node">{++number}</span>
                {level}
              </li>
            ))}
            {world.event && (
              <li>
                <span className="node big">★</span>
                אירוע גדול: {world.event}
              </li>
            )}
          </ol>
        </section>
      ))}
      <p className="final">אירוע הסיום: משימת החילוץ</p>
    </>
  )
}
