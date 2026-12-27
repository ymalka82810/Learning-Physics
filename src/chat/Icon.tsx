const ICONS = {
  info: 'M12 3a9 9 0 1 0 .1 0M12 11v6M12 7.5v.1',
  send: 'M20 4L3 11l7 3 3 7zM20 4L10 14',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  picture: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5a1 1 0 1 0 .1 0',
  poll: 'M4 5h10M4 12h16M4 19h6M4 3v4M4 10v4M4 17v4',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
  close: 'M6 6.2c4 3.6 7.6 7.4 12 11.6M18 6c-3.8 4-7.8 8-12 12',
  reply: 'M14 6l6 5.5-6 5.5M20 11.5H11c-4 0-7 2.5-7 7',
  copy: 'M9 8h10v12H9zM15 8V4H5v12h4',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5-11 11zM14 6.5l3.5 3.5',
}
export const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)
