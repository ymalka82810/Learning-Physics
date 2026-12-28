/** קובץ הקוד של האתר, ששמו משתנה בכל פרסום */
export const bundleOf = (html: string) => /assets\/index-[\w-]+\.js/.exec(html)?.[0] ?? null
