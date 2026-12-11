import { getDefcon } from '@/lib/defcon'
import { DEFCON_LEVELS } from '@/lib/defconLevels'

// The current alert level, driven by order volume (or pinned by an admin).
export async function GET() {
  const defcon = await getDefcon()
  const info = DEFCON_LEVELS[defcon.level]
  return Response.json({
    level: defcon.level,
    label: info.label,
    summary: info.summary,
    directive: info.directive,
    ordersLast24h: defcon.ordersLast24h,
    override: defcon.override,
  })
}
