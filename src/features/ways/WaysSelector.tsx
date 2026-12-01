'use client'

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

import type { SectionsContent } from '@/content/sections'
import styles from './ways-selector.module.css'

type WaysContent = SectionsContent['ways']

const pad = (value: number) => String(value).padStart(2, '0')

/** 0° points up; positive angles turn clockwise. */
const round = (value: number) => Math.round(value * 100) / 100

const polar = (deg: number, r: number, cx = 180, cy = 180) => {
  const rad = (deg * Math.PI) / 180
  return [round(cx + r * Math.sin(rad)), round(cy - r * Math.cos(rad))] as const
}

const arc = (deg: number, spread: number, r: number) => {
  const [x1, y1] = polar(deg - spread, r)
  const [x2, y2] = polar(deg + spread, r)
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

const TICKS = Array.from({ length: 60 }, (_, i) => i * 6)

interface WaysSelectorProps {
  data: WaysContent
  locale: string
}

/**
 * (05) Ways to work — the stage selector.
 * One instrument instead of three cards: a rotary switch on the brand stage,
 * a readout sheet, and a detent strip that keeps all three ways visible.
 */
export function WaysSelector({ data, locale }: WaysSelectorProps) {
  const rtl = locale === 'ar'
  const [active, setActive] = useState(0)
  const [shown, setShown] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([])

  const stops = [52 * (rtl ? 1 : -1), 0, -52 * (rtl ? 1 : -1)]
  const way = data.ways[active]

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frame = requestAnimationFrame(() => setShown(true))
      return () => cancelAnimationFrame(frame)
    }

    const observer = new IntersectionObserver(
      (entries, io) => {
        if (!entries[0]?.isIntersecting) return
        setShown(true)
        io.disconnect()
      },
      { threshold: 0.12 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const select = (index: number) => {
    setActive(index)
    buttonsRef.current[index]?.focus({ preventScroll: true })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = data.ways.length - 1
    let next: number | null = null

    if (event.key === 'ArrowDown') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowUp') next = index === 0 ? last : index - 1
    else if (event.key === 'ArrowRight') next = rtl ? (index === 0 ? last : index - 1) : index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = rtl ? (index === last ? 0 : index + 1) : index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last

    if (next === null) return
    event.preventDefault()
    select(next)
  }

  return (
    <section className="sec sec--line" id="ways" aria-labelledby="ways-title" ref={sectionRef} data-shown={shown}>
      <div className="shell frame">
        <span className="x x--tl" />
        <span className="x x--tr" />

        <header className={styles.head}>
          <div>
            <span className="label">{data.label}</span>
            <h2 className={styles.title} id="ways-title">
              {data.title.split('\n').map((line, index, lines) => (
                <span className={styles.line} key={line}>
                  {line}
                  {index < lines.length - 1 ? ' ' : ''}
                </span>
              ))}
            </h2>
          </div>

          <div className={styles.headSide}>
            <p className={styles.body}>{data.body}</p>
            <div className={styles.meta}>
              <span>{data.sheet}</span>
              <span>
                <b>{pad(data.ways.length)}</b> {data.waysWord}
              </span>
            </div>
          </div>
        </header>

        <div className={styles.board}>
          <span className={`${styles.screw} ${styles.screwTl}`} aria-hidden="true" />
          <span className={`${styles.screw} ${styles.screwTr}`} aria-hidden="true" />
          <span className={`${styles.screw} ${styles.screwBl}`} aria-hidden="true" />
          <span className={`${styles.screw} ${styles.screwBr}`} aria-hidden="true" />

          <div className={styles.dialPane}>
            <div className={styles.dialTop}>
              <span>{data.selector.head}</span>
              <span>
                <b>{pad(active + 1)}</b> / {pad(data.ways.length)}
              </span>
            </div>

            <div className={styles.dialStage}>
              <div className={styles.dialBox}>
                <svg className={styles.dial} viewBox="0 0 360 360" role="presentation" aria-hidden="true">
                  <circle cx={180} cy={180} r={140} fill="none" stroke="currentColor" strokeWidth={1} opacity={0.35} />
                  <circle
                    cx={180}
                    cy={180}
                    r={108}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1}
                    strokeDasharray="2 6"
                    opacity={0.18}
                  />

                  {TICKS.map((deg) => {
                    const major = deg % 30 === 0
                    const [x1, y1] = polar(deg, major ? 126 : 131)
                    const [x2, y2] = polar(deg, 140)
                    return (
                      <line
                        key={deg}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="currentColor"
                        strokeWidth={1}
                        opacity={major ? 0.5 : 0.22}
                      />
                    )
                  })}

                  {stops.map((deg, index) => {
                    const [dotX, dotY] = polar(deg, 128)
                    const [numX, numY] = polar(deg, 156)
                    return (
                      <g
                        key={deg}
                        className={styles.stop}
                        data-on={active === index}
                        onClick={() => select(index)}
                        pointerEvents="all"
                      >
                        <path className={styles.stopArc} d={arc(deg, 7, 141)} fill="none" />
                        <circle className={styles.stopDot} cx={dotX} cy={dotY} r={3} />
                        <circle cx={dotX} cy={dotY} r={18} fill="transparent" />
                        <text className={styles.stopNum} x={numX} y={numY} textAnchor="middle" dominantBaseline="middle">
                          {pad(index + 1)}
                        </text>
                      </g>
                    )
                  })}
                </svg>

                <span className={styles.knobDisc} aria-hidden="true" />
                <span
                  className={styles.needleWrap}
                  style={{ '--angle': `${stops[active]}deg` } as CSSProperties}
                  aria-hidden="true"
                >
                  <span className={styles.needle} />
                </span>
                <span className={styles.hub} aria-hidden="true" />
              </div>
            </div>

            <p className={styles.dialHint}>{data.selector.hint}</p>
          </div>

          <div className={styles.readout}>
            <div className={styles.readoutTop}>
              <span>
                {data.readout.way} <b>{pad(active + 1)}</b> / {pad(data.ways.length)}
              </span>
              <span>
                {data.readout.stage}: {way.stage}
              </span>
            </div>

            <h3 className={styles.readoutTitle}>{way.title}</h3>
            <p className={styles.readoutDesc}>{way.desc}</p>

            <div className={styles.specs}>
              <div>
                <span className={styles.specLabel}>{data.readout.duration}</span>
                <b className={styles.specValue}>{way.meta}</b>
              </div>
              <div>
                <span className={styles.specLabel}>{data.readout.bestFor}</span>
                <p className={styles.specText}>{way.bestFor}</p>
              </div>
            </div>

            <div className={styles.gets}>
              <span className={styles.getsLabel}>{data.readout.gets}</span>
              <ul>
                {way.gets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className={styles.ctaRow}>
              <a className={styles.cta} href={`/${locale}#contact`}>
                <span>{data.cta}</span>
                <span className={styles.ctaArrow} aria-hidden="true">
                  ↗
                </span>
              </a>
            </div>
          </div>

          <div className={styles.controls} role="radiogroup" aria-label={data.selector.head}>
            {data.ways.map((item, index) => (
              <button
                key={item.n}
                type="button"
                role="radio"
                aria-checked={active === index}
                tabIndex={active === index ? 0 : -1}
                className={styles.control}
                data-on={active === index}
                onClick={() => setActive(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                ref={(el) => {
                  buttonsRef.current[index] = el
                }}
              >
                <span className={styles.controlNum}>{item.n}</span>
                <span className={styles.controlStage}>{item.stage}</span>
                <span className={styles.controlTitle}>{item.title}</span>
                <span className={styles.controlMeta}>{item.meta}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
