/**
 * דפדפן שחוסם אחסון (״חסימת כל העוגיות״, או דפדפן שבתוך אפליקציה) זורק שגיאה בכל גישה אליו, וכך גם אחסון מלא.
 * אז האתר ממשיך עם אחסון שנשאר רק עד הרענון. main.tsx טוען את זה לפני כל השאר.
 */
export function memoryStorage(real?: Storage | null): Storage {
  const items = new Map<string, string>()
  try {
    // אחסון מלא עדיין אפשר לקרוא
    for (let i = 0; i < (real?.length ?? 0); i++) items.set(real!.key(i)!, real!.getItem(real!.key(i)!)!)
  } catch {
    // חסום גם לקריאה
  }
  return {
    get length() {
      return items.size
    },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, String(value)),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
  }
}

export function ensureStorage(host: object, name: 'localStorage' | 'sessionStorage') {
  let real: Storage | null = null
  try {
    real = (host as Record<typeof name, Storage | null>)[name]
    real!.setItem('test', '1')
    real!.removeItem('test')
  } catch {
    Object.defineProperty(host, name, { configurable: true, value: memoryStorage(real) })
  }
}

if (typeof window !== 'undefined') {
  ensureStorage(window, 'localStorage')
  ensureStorage(window, 'sessionStorage')
}
