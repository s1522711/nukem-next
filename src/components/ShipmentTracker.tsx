'use client'

import { useEffect, useState } from 'react'
import { MAP_VIEWBOX } from '@/lib/countryCoords'
import { DEPOT, getShipmentStatus, pointOnRoute, routeControlPoint } from '@/lib/shipment'

// Starts from the server's clock (so the first render matches) and ticks once a second until delivered.
function useShipment(createdAt: number, serverNow: number) {
  const [now, setNow] = useState(serverNow)
  const status = getShipmentStatus(createdAt, now)

  useEffect(() => {
    if (status.delivered) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [status.delivered])

  return status
}

const formatTime = (ms: number) =>
  new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'UTC' })

export function ShipmentTracker({
  createdAt,
  serverNow,
  destination: knownDestination,
}: {
  createdAt: number
  serverNow: number
  destination: [number, number] | null
}) {
  const status = useShipment(createdAt, serverNow)
  const { x, y, width, height } = MAP_VIEWBOX
  // Unknown destinations get parked in the middle of the map.
  const destination = knownDestination ?? [x + width / 2, y + height / 2]
  const control = routeControlPoint(DEPOT, destination)
  const route = `M ${DEPOT[0]} ${DEPOT[1]} Q ${control[0]} ${control[1]} ${destination[0]} ${destination[1]}`
  const [px, py] = pointOnRoute(DEPOT, control, destination, status.progress)

  return (
    <div className="bg-obsidian border border-obsidian-border p-6 mb-10 tactical-border-sm relative overflow-hidden">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-crimson"></div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-lg font-bold text-slate-200 tracking-widest uppercase flex items-center gap-2">
          <span className="w-2 h-2 bg-crimson animate-pulse-fast"></span> Shipment Telemetry
        </h3>
        <span className={`font-mono text-xs font-bold tracking-widest ${status.delivered ? 'text-cyan-glow' : 'text-green-400 animate-pulse'}`}>
          {status.current.code}
        </span>
      </div>

      <div className="relative border border-obsidian-border bg-obsidian-light/40 mb-6">
        <svg viewBox={`${x} ${y} ${width} ${height}`} className="w-full h-auto" role="img" aria-label={`Shipment is ${Math.round(status.progress * 100)}% of the way to its destination`}>
          <image href="/world.svg" x={x} y={y} width={width} height={height} opacity={0.35} />
          <path d={route} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="6 6" className="text-slate-600" />
          <path d={route} fill="none" stroke="currentColor" strokeWidth={3} pathLength={1} strokeDasharray={`${status.progress} 1`} className="text-crimson" />
          <circle cx={DEPOT[0]} cy={DEPOT[1]} r={6} className="fill-slate-400" />
          <text x={DEPOT[0]} y={DEPOT[1] + 22} textAnchor="middle" className="fill-slate-400 font-mono" fontSize={14}>[REDACTED]</text>
          <circle cx={destination[0]} cy={destination[1]} r={7} fill="none" stroke="currentColor" strokeWidth={2} className="text-cyan-glow" />
          <circle cx={destination[0]} cy={destination[1]} r={2.5} className="fill-cyan-glow" />
          {!knownDestination && (
            <text x={destination[0]} y={destination[1] + 24} textAnchor="middle" className="fill-cyan-glow font-mono" fontSize={14}>UNDISCLOSED LOCATION</text>
          )}
          {!status.delivered && (
            <g>
              <circle cx={px} cy={py} r={14} className="fill-crimson/30 animate-ping" style={{ transformOrigin: `${px}px ${py}px` }} />
              <circle cx={px} cy={py} r={6} className="fill-crimson" />
            </g>
          )}
        </svg>
        <div className="absolute top-2 right-3 font-mono text-[10px] tracking-widest text-slate-400 uppercase">
          ETA {status.delivered ? 'ARRIVED' : `${Math.round(status.progress * 100)}%`}
        </div>
      </div>

      <ol className="space-y-3 font-mono text-xs" aria-live="polite">
        {status.history.map((stage, i) => (
          <li key={stage.code} className={`flex gap-4 ${i === 0 ? 'text-green-400' : 'text-slate-500'}`}>
            <span className="shrink-0 w-40 tracking-widest">{formatTime(stage.at)} UTC</span>
            <span className="uppercase tracking-wider">{stage.message}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
