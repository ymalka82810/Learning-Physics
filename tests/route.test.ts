import { beforeAll, expect, it, vi } from 'vitest'

let routeOf: typeof import('../src/shared/router').routeOf
beforeAll(async () => {
  vi.stubGlobal('window', { location: { hash: '' }, matchMedia: () => ({ matches: false }), addEventListener() {}, history: {} })
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} })
  ;({ routeOf } = await import('../src/shared/router'))
})

it('הכתובת מתפרקת לחלקים, גם בעברית', () => {
  expect(routeOf('#/practice/velocity-1/')).toEqual(['practice', 'velocity-1'])
  expect(routeOf('#/join/%D7%90')).toEqual(['join', 'א'])
  expect(routeOf('')).toEqual([])
})
it('קישור שנחתך באמצע אות לא מפיל את האתר', () => {
  expect(routeOf('#/join/ABC%D7')).toEqual(['join', 'ABC%D7'])
  expect(routeOf('#/%')).toEqual(['%'])
})
