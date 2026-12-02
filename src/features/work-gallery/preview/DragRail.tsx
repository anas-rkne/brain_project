'use client'

import { useRef, type ReactNode } from 'react'

interface DragRailProps {
  children: ReactNode
  className?: string
}

/**
 * Horizontal rail with mouse drag-to-scroll. The rail itself is forced to
 * `direction: ltr` (film-strip reading order), so scrollLeft behaves the same
 * in every browser and does not flip under the RTL page.
 */
export function DragRail({ children, className }: DragRailProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const drag = useRef({ active: false, startX: 0, startLeft: 0 })

  return (
    <div
      ref={railRef}
      className={className}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') return
        const rail = railRef.current
        if (!rail) return
        drag.current = { active: true, startX: event.clientX, startLeft: rail.scrollLeft }
        try {
          rail.setPointerCapture(event.pointerId)
        } catch {
          // Ignore pointers that are no longer active.
        }
      }}
      onPointerMove={(event) => {
        const rail = railRef.current
        if (!rail || !drag.current.active) return
        rail.scrollLeft = drag.current.startLeft - (event.clientX - drag.current.startX)
      }}
      onPointerUp={(event) => {
        const rail = railRef.current
        if (!rail || !drag.current.active) return
        drag.current.active = false
        try {
          rail.releasePointerCapture(event.pointerId)
        } catch {
          // Ignore pointers that are no longer active.
        }
      }}
      onPointerCancel={() => {
        drag.current.active = false
      }}
    >
      {children}
    </div>
  )
}
