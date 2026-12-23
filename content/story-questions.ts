/*
 * שאלות ההבנה בתוך שלבי המפה: לפי מזהה השלב, איזו שאלה, ואחרי כמה סעיפים היא מופיעה (0 הוא לפני סעיף א).
 * בוחרים מקום שבו היא לא מגלה את התשובה של סעיף שעוד לא נפתר.
 */
export const storyQuestions: Record<string, { itemId: string; after: number }> = {
  'units-1-speed': { itemId: 'check-units', after: 1 },
  'velocity-1-displacement': { itemId: 'signs-back', after: 1 },
  'velocity-2-halves': { itemId: 'formula-average', after: 1 },
  'velocity-3-slope': { itemId: 'graphs-flat', after: 1 },
  'velocity-5-from-rest': { itemId: 'formula-constant', after: 1 },
  'velocity-5-two-stages': { itemId: 'intuition-slow', after: 1 },
  'velocity-6-rectangle': { itemId: 'graphs-constant-speed', after: 1 },
  'velocity-7-start': { itemId: 'reading-rest', after: 1 },
  'velocity-7-brake': { itemId: 'formula-no-time', after: 1 },
  'velocity-7-reaction': { itemId: 'math-double', after: 1 },
  'fall-1-height': { itemId: 'math-square', after: 1 },
  'fall-1-impact': { itemId: 'intuition-drop', after: 1 },
  'fall-2-top': { itemId: 'intuition-top', after: 1 },
  'fall-3-time': { itemId: 'reading-horizontal', after: 1 },
  'fall-3-range': { itemId: 'intuition-bullet', after: 1 },
  'newton-2-count': { itemId: 'diagrams-pull', after: 1 },
  'newton-3-glide': { itemId: 'intuition-glide', after: 1 },
  'newton-3-balance': { itemId: 'reading-constant', after: 1 },
  'newton-5-weight': { itemId: 'check-normal', after: 1 },
  'newton-6-crash': { itemId: 'intuition-truck', after: 1 },
  'newton-9-smooth': { itemId: 'reading-smooth', after: 0 },
  'newton-9-rough': { itemId: 'diagrams-slope', after: 0 },
  'newton-9-hold': { itemId: 'signs-components', after: 1 },
  'newton-10-below': { itemId: 'formula-friction', after: 1 },
}
