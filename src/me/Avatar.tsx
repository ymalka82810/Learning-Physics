import './me.css'

export const GEAR = 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2'
export const PERSON = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-6 8-6s8 1 8 6'

/** התמונה של המשתמש, או האות הראשונה של שמו, עם סמל קטן שמראה לאן לחיצה תוביל */
export function Avatar({ photo, name, icon, size, frame }: { photo: string | null; name: string; icon: string; size: 'big' | 'small'; frame?: number }) {
  return (
    <span className="avatar" data-size={size} data-frame={frame}>
      {photo ? <img src={photo} alt="" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{name.trim()[0]}</span>}
      <i aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d={icon} />
        </svg>
      </i>
    </span>
  )
}
