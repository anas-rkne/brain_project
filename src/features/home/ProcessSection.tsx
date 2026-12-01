'use client'

import { useEffect, useRef, type CSSProperties } from 'react'

import type { SectionsContent } from '@/content/sections'

interface ProcessSectionProps {
  data: SectionsContent['process']
}

/**
 * (07) Process — the job ticket.
 * A routing card on the press bed: four stages, four approval gates,
 * one hatched bar per stage. No cards, no icons, no glow.
 */
export function ProcessSection({ data }: ProcessSectionProps) {
  const ticketRef = useRef<HTMLDivElement>(null)
  const { ticket } = data

  useEffect(() => {
    const ticketEl = ticketRef.current
    if (!ticketEl) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !('IntersectionObserver' in window)) {
      ticketEl.setAttribute('data-run', '')
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        ticketEl.setAttribute('data-run', '')
        io.disconnect()
      },
      { threshold: 0.22 },
    )
    io.observe(ticketEl)
    return () => io.disconnect()
  }, [])

  return (
    <section className="sec sec--line" id="process">
      <div className="shell frame">
        <span className="x x--tl" />
        <span className="x x--tr" />

        <div className="split">
          <div className="rv">
            <span className="label">{data.label}</span>
            <h2 className="h-lg" style={{ marginTop: 16 }}>
              <span className="dim">{data.titleA}</span>
              <br />
              {data.titleB}
            </h2>
          </div>
          <div className="right rv" style={{ '--d': 120 } as CSSProperties}>
            <p>{data.body}</p>
          </div>
        </div>

        <div className="jt rv" ref={ticketRef} style={{ '--d': 80 } as CSSProperties}>
          <div className="jt__band">
            <b>{ticket.band}</b>
            <span>{ticket.job}</span>
            <span className="jt__route">
              <i aria-hidden="true" />
              {ticket.route}
            </span>
          </div>

          <div className="jt__body">
            <div className="jt__grid" aria-hidden="true">
              <span />
              <span className="jt__col">{ticket.gatesLabel}</span>
              <div className="jt__scale">
                {data.cards.map((card, index) => (
                  <span key={card.code}>{String(index + 1).padStart(2, '0')}</span>
                ))}
              </div>
            </div>

            <ol className="jt__list">
              {data.cards.map((card, index) => (
                <li className="jt__row" key={card.code}>
                  <span className="jt__num" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <div className="jt__copy">
                    <span className="jt__code">{card.code}</span>
                    <h3 className="jt__title">{card.title}</h3>
                    <p className="jt__desc">{card.desc}</p>
                  </div>

                  <div className="jt__track" aria-hidden="true">
                    <span className="jt__slot" style={{ gridColumn: `1 / span ${index + 1}` }}>
                      <span className="jt__bar" style={{ '--d': `${index * 110}ms` } as CSSProperties} />
                      <span
                        className="jt__gate"
                        style={{ '--d': `${380 + index * 110}ms` } as CSSProperties}
                      />
                    </span>
                  </div>
                </li>
              ))}
            </ol>

            <div className="jt__foot">
              <p className="jt__note">{ticket.gateNote}</p>
              <span className="jt__stamp">{ticket.stamp}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
