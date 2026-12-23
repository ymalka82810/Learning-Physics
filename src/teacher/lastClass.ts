/** הכיתה האחרונה שהמורה עבד בה, כדי שמעבר בין האזורים לא יחזיר לכיתה הראשונה */
const KEY = 'teacher-class'

export const lastClass = () => sessionStorage.getItem(KEY)
export const rememberClass = (id: string) => sessionStorage.setItem(KEY, id)
