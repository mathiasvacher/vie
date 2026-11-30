import type { SubscriptionPayload } from '../../types'
import { initials, subColor } from '../../utils/subscriptions'

export default function SubLogo({ sub }: { sub: SubscriptionPayload }) {
  return (
    <span className="sub-logo" style={{ background: subColor(sub) }} aria-hidden="true">
      {initials(sub.name)}
    </span>
  )
}
