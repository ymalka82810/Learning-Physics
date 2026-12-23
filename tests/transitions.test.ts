import { build, type Rollup } from 'vite'
import { expect, it } from 'vitest'

// הבנייה מקצרת את ה־CSS, וכבר קרה שהיא מחקה את ההחלקה שעבדה במחשב
it('ההחלקה בין מסכים נשארת גם אחרי הבנייה', async () => {
  const result = (await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, rollupOptions: { input: 'src/shared/transitions.css' } },
  })) as Rollup.RollupOutput
  const css = result.output.map((f) => (f.type === 'asset' ? String(f.source) : '')).join('')
  const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
  for (const side of ['old', 'new']) {
    const mine = rules.filter(([, selector]) => selector!.split(',').some((s) => s.trim() === `::view-transition-${side}(root)`)).map(([, , body]) => body)
    expect(mine.join(';')).toMatch(/\.42s|420ms/)
    expect(mine.join(';')).not.toContain('animation:none')
  }
})
