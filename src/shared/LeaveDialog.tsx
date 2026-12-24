import { Warning } from './Confirm'
import { stopAsking, useAsking } from './leaveGuard'

export function LeaveDialog() {
  const asking = useAsking()
  if (!asking) return null
  return (
    <Warning title={asking.warning.title} action="לצאת" cancel="להישאר" onConfirm={async () => asking.leave()} onClose={stopAsking}>
      {asking.warning.text.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </Warning>
  )
}
