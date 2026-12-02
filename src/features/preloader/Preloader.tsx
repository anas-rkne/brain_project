'use client'

import { useEffect, useState } from 'react'

export function Preloader() {
  const [percent, setPercent] = useState(0)
  const [stats, setStats] = useState<number[]>([0, 0, 0, 0, 0, 0])
  const [done, setDone] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    let raf = 0
    let timeout: number | undefined

    const finish = () => {
      setDone(true)
      timeout = window.setTimeout(() => setGone(true), 700)
      document.body.style.overflow = ''
    }

    document.body.style.overflow = 'hidden'

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }

    const duration = 1200
    let start: number | null = null

    const tick = (time: number) => {
      if (start === null) start = time
      const progress = Math.min(1, (time - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)

      setPercent(Math.round(eased * 100))
      setStats(Array.from({ length: 6 }, (_, index) => Math.min(99, Math.round(eased * 100 * (0.55 + 0.09 * index)))))

      if (progress < 1) raf = requestAnimationFrame(tick)
      else timeout = window.setTimeout(finish, 180)
    }

    raf = requestAnimationFrame(tick)

    const skip = () => finish()
    window.addEventListener('wheel', skip, { once: true, passive: true })
    window.addEventListener('touchstart', skip, { once: true, passive: true })
    window.addEventListener('click', skip, { once: true })

    const guard = window.setTimeout(finish, 4000)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timeout)
      window.clearTimeout(guard)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchstart', skip)
      window.removeEventListener('click', skip)
      document.body.style.overflow = ''
    }
  }, [])

  if (gone) return null

  return (
    <div className={`boot${done ? ' done' : ''}`} aria-hidden="true">
      <div className="boot__top">
        <span>مش مصمّم للحظة.</span>
        <span>BRM-001 · SYSTEM ONLINE</span>
        <span>مصمّم للي بعدها.</span>
      </div>

      <div className="boot__body">
        <div className="boot__col">
          <div className="boot__stat"><b>الهوية</b><i>{String(stats[0]).padStart(3, '0')}%</i></div>
          <div className="boot__stat"><b>التشغيل</b><i>{String(stats[1]).padStart(3, '0')}%</i></div>
          <div className="boot__stat"><b>البناء الرقمي</b><i>{String(stats[2]).padStart(3, '0')}%</i></div>
        </div>

        <div className="boot__core">
          <div className="boot__ring" />
          <div className="boot__ring boot__ring--d" />
          <div className="boot__disc">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/SVG/logo-lockup.svg" alt="" aria-hidden="true" />
          </div>
          <div className="boot__tags">
            <span className="boot__tag boot__tag--a">BUILD_ID // BRM-001<i /></span>
            <span className="boot__tag boot__tag--b"><i />SYSTEM // BRAIN MEDIA</span>
            <span className="boot__tag boot__tag--c">PROTOCOL // BRAND<i /></span>
            <span className="boot__tag boot__tag--d"><i />STATUS // INITIALIZING</span>
          </div>
          <span className="boot__dash boot__dash--l" />
          <span className="boot__dash boot__dash--r" />
        </div>

        <div className="boot__col boot__col--r">
          <div className="boot__stat" style={{ textAlign: 'left' }}><b>Identity</b><i>{String(stats[3]).padStart(3, '0')}%</i></div>
          <div className="boot__stat" style={{ textAlign: 'left' }}><b>Operations</b><i>{String(stats[4]).padStart(3, '0')}%</i></div>
          <div className="boot__stat" style={{ textAlign: 'left' }}><b>Digital</b><i>{String(stats[5]).padStart(3, '0')}%</i></div>
        </div>
      </div>

      <div className="boot__pct">{String(percent).padStart(3, '0')}%</div>
      <div className="boot__hatch" />
      <div className="boot__bar" />
    </div>
  )
}
