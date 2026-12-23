/** מספרים בולטים, אחד בכל משבצת */
export function Tiles({ items }: { items: [name: string, value: string][] }) {
  return (
    <dl className="tiles">
      {items.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
