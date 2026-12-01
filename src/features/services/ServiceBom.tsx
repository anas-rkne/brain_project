'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

import type { SectionsContent } from '@/content/sections'
import styles from './service-bom.module.css'

type ServicesContent = SectionsContent['services']

const pad = (value: number) => String(value).padStart(2, '0')

interface ServiceBomProps {
  data: ServicesContent
  locale: string
}

/**
 * (04) Services — the assembly table.
 * A bill of materials next to an exploded view of the brand system.
 * Toggling a part inks it in the drawing; the job ticket keeps the count.
 */
export function ServiceBom({ data, locale }: ServiceBomProps) {
  const [on, setOn] = useState<boolean[]>(() => data.rows.map(() => true))
  const [hover, setHover] = useState<number | null>(null)
  const [shown, setShown] = useState(false)
  const [leader, setLeader] = useState<{
    index: number
    d: string
    x1: number
    y1: number
    x2: number
    y2: number
  } | null>(null)
  const ref = useRef<HTMLElement>(null)
  const deskRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([])
  const plateRefs = useRef<Array<HTMLDivElement | null>>([])

  useEffect(() => {
    const node = ref.current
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
      { threshold: 0.18 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const toggle = (index: number) => {
    setOn((current) => current.map((value, i) => (i === index ? !value : value)))
  }

  /** Draw a callout from the BOM row to its plate, in the gap between columns. */
  const measureLeader = (index: number) => {
    const desk = deskRef.current
    const row = rowRefs.current[index]
    const plate = plateRefs.current[index]
    if (!desk || !row || !plate) return

    const deskRect = desk.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    const plateRect = plate.getBoundingClientRect()
    const diagramLeft = plateRect.left < rowRect.left

    const x1 = (diagramLeft ? rowRect.left : rowRect.right) - deskRect.left
    const y1 = rowRect.top + rowRect.height / 2 - deskRect.top
    const x2 = (diagramLeft ? plateRect.right : plateRect.left) - deskRect.left
    const y2 = plateRect.top + plateRect.height / 2 - deskRect.top
    const midX = (x1 + x2) / 2

    setLeader({
      index,
      d: `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`,
      x1,
      y1,
      x2,
      y2,
    })
  }

  const activate = (index: number) => {
    setHover(index)
    measureLeader(index)
  }

  const deactivate = () => {
    setHover(null)
    setLeader(null)
  }

  const count = on.filter(Boolean).length
  const codes = data.rows.filter((_, index) => on[index]).map((row) => row.code)

  return (
    <section
      className="sec sec--line"
      id="services"
      aria-labelledby="services-title"
      ref={ref}
      data-shown={shown}
    >
      <div className="shell frame">
        <span className="x x--tl" />
        <span className="x x--tr" />

        <header className={styles.head}>
          <div>
            <span className="label">{data.label}</span>
            <h2 className={styles.title} id="services-title">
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
                <b>{pad(count)}</b>/{pad(data.rows.length)} {data.partsWord}
              </span>
            </div>
          </div>
        </header>

        <div className={styles.desk} ref={deskRef}>
          {leader && (
            <svg className={styles.leaders} aria-hidden="true">
              <path key={`line-${leader.index}`} className={styles.leaderLine} d={leader.d} pathLength={1} />
              <circle
                key={`start-${leader.index}`}
                className={styles.leaderDot}
                cx={leader.x1}
                cy={leader.y1}
                r={2.5}
              />
              <circle
                key={`end-${leader.index}`}
                className={styles.leaderDot}
                cx={leader.x2}
                cy={leader.y2}
                r={3}
              />
            </svg>
          )}

          <div className={styles.diagram}>
            <div className={styles.diagramHead}>
              <span>{data.view}</span>
              <span className={styles.readout}>
                <b>{pad(count)}</b> / {pad(data.rows.length)}
              </span>
            </div>

            <div className={styles.stack}>
              {data.rows.map((row, index) => (
                <div
                  className={styles.plate}
                  key={row.code}
                  data-on={on[index]}
                  data-hover={hover === index}
                  style={{ '--i': index } as CSSProperties}
                  ref={(el) => {
                    plateRefs.current[index] = el
                  }}
                >
                  <span className={styles.plateRule} aria-hidden="true" />
                  <div className={styles.plateHead}>
                    <span className={styles.plateCode}>
                      {row.n.replace('.', '')} / {row.code}
                    </span>
                    <span className={styles.plateName}>{row.title}</span>
                  </div>
                  <svg className={styles.art} viewBox="0 0 520 104" role="presentation" aria-hidden="true">
                    <Artifact index={index} />
                  </svg>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.bom}>
            <div className={styles.tableHead} aria-hidden="true">
              <span>{data.cols.part}</span>
              <span>{data.cols.scope}</span>
              <span>{data.cols.state}</span>
            </div>

            <ul className={styles.list}>
              {data.rows.map((row, index) => (
                <li className={styles.item} key={row.code}>
                  <button
                    type="button"
                    className={styles.row}
                    data-on={on[index]}
                    aria-pressed={on[index]}
                    aria-label={`${row.title} — ${row.out}`}
                    onClick={() => toggle(index)}
                    onMouseEnter={() => activate(index)}
                    onMouseLeave={deactivate}
                    onFocus={() => activate(index)}
                    onBlur={deactivate}
                    ref={(el) => {
                      rowRefs.current[index] = el
                    }}
                  >
                    <span className={styles.num}>
                      {row.n.replace('.', '')}
                      <em>{row.code}</em>
                    </span>
                    <span className={styles.main}>
                      <span className={styles.rowTitle}>{row.title}</span>
                      <span className={styles.rowDesc}>{row.desc}</span>
                      <span className={styles.rowMeta}>
                        <span className={styles.tags}>{row.tags.join(' · ')}</span>
                        <span className={styles.out}>{row.out}</span>
                      </span>
                    </span>
                    <span className={styles.box} aria-hidden="true">
                      <i />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className={styles.ticket}>
              <div className={styles.ticketMain}>
                <span className={styles.ticketLabel}>{data.ticket.label}</span>
                <span className={styles.ticketCount}>
                  <b>{pad(count)}</b>
                  <span> / {pad(data.rows.length)}</span>
                  <em>{data.ticket.count}</em>
                </span>
                <span className={styles.ticketCodes}>{codes.length ? codes.join(' · ') : data.ticket.empty}</span>
              </div>

              <a className={styles.cta} href={`/${locale}#contact`}>
                <span>{data.ticket.cta}</span>
                <span className={styles.ctaArrow} aria-hidden="true">
                  ↗
                </span>
              </a>
            </div>

            <p className={styles.hint}>{data.ticket.hint}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Artifact({ index }: { index: number }) {
  if (index === 0) return <IdentityArt />
  if (index === 1) return <OpsArt />
  if (index === 2) return <BuildArt />
  return <ArabicArt />
}

/* 01 — identity: logo construction grid, type stack, ink strip */
function IdentityArt() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={`v${i}`} x1={212 + i * 16} y1={10} x2={212 + i * 16} y2={94} opacity={0.18} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={`h${i}`} x1={212} y1={20 + i * 16} x2={308} y2={20 + i * 16} opacity={0.18} />
      ))}

      <line x1={172} y1={52} x2={348} y2={52} strokeDasharray="2 5" opacity={0.32} />
      <line x1={260} y1={2} x2={260} y2={102} strokeDasharray="2 5" opacity={0.32} />

      <circle cx={260} cy={52} r={34} />
      <rect x={237} y={29} width={46} height={46} transform="rotate(45 260 52)" />
      <circle cx={260} cy={52} r={2.4} fill="currentColor" stroke="none" />

      <line x1={260} y1={12} x2={260} y2={20} opacity={0.45} />
      <line x1={260} y1={84} x2={260} y2={92} opacity={0.45} />

      <g opacity={0.5}>
        <rect x={38} y={34} width={92} height={6} fill="currentColor" stroke="none" />
        <rect x={38} y={48} width={70} height={6} fill="currentColor" stroke="none" />
        <rect x={38} y={62} width={50} height={6} fill="currentColor" stroke="none" />
        <rect x={38} y={78} width={16} height={16} />
      </g>

      <g opacity={0.75}>
        <rect x={380} y={26} width={12} height={56} fill="currentColor" stroke="none" opacity={0.22} />
        <rect x={400} y={26} width={12} height={56} fill="currentColor" stroke="none" className={styles.accent} />
        <rect x={420} y={26} width={12} height={56} fill="currentColor" stroke="none" opacity={0.5} />
        <rect x={440} y={26} width={12} height={56} fill="currentColor" stroke="none" opacity={0.1} />
        <line x1={380} y1={92} x2={452} y2={92} opacity={0.4} />
      </g>
    </g>
  )
}

/* 02 — digital ops: content calendar + feed rows */
const OPS_CELLS: Array<[number, number]> = [
  [1, 0],
  [3, 1],
  [5, 2],
  [2, 3],
  [6, 1],
]

function OpsArt() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1">
      {[0, 1, 2, 3, 4, 5, 6].map((c) =>
        [0, 1, 2, 3].map((r) => {
          const filled = OPS_CELLS.some(([fc, fr]) => fc === c && fr === r)
          const accent = c === 5 && r === 2
          return (
            <rect
              key={`${c}-${r}`}
              x={40 + c * 20}
              y={14 + r * 20}
              width={13}
              height={13}
              fill={filled ? 'currentColor' : 'none'}
              fillOpacity={filled ? 0.8 : 0}
              strokeOpacity={filled ? 0 : 0.28}
              className={accent ? styles.accent : undefined}
            />
          )
        }),
      )}

      {[0, 1, 2, 3, 4, 5, 6].map((c) => (
        <line key={`t${c}`} x1={40 + c * 20} y1={6} x2={46 + c * 20} y2={6} opacity={0.3} />
      ))}

      <path d="M196 52 H228" opacity={0.3} />
      <path d="M222 48 L228 52 L222 56" opacity={0.3} />

      {[0, 1, 2].map((i) => (
        <g key={`f${i}`} transform={`translate(252 ${12 + i * 28})`}>
          <rect width={26} height={26} opacity={0.45} />
          <line x1={36} y1={7} x2={36 + (i === 1 ? 96 : 128)} y2={7} opacity={0.5} />
          <line x1={36} y1={17} x2={36 + (i === 2 ? 66 : 104)} y2={17} opacity={0.22} />
        </g>
      ))}

      <g opacity={0.45}>
        <line x1={444} y1={84} x2={500} y2={84} />
        <rect x={448} y={64} width={8} height={20} fill="currentColor" stroke="none" />
        <rect x={464} y={50} width={8} height={34} fill="currentColor" stroke="none" />
        <rect x={480} y={36} width={8} height={48} fill="currentColor" stroke="none" />
      </g>
    </g>
  )
}

/* 03 — digital build: three breakpoints on one baseline */
function BuildArt() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1">
      <g transform="translate(36 14)">
        <rect width={248} height={78} />
        <line x1={0} y1={12} x2={248} y2={12} opacity={0.4} />
        <circle cx={7} cy={6} r={1.6} fill="currentColor" stroke="none" opacity={0.5} />
        <circle cx={13} cy={6} r={1.6} fill="currentColor" stroke="none" opacity={0.5} />
        <circle cx={19} cy={6} r={1.6} fill="currentColor" stroke="none" opacity={0.5} />
        <rect x={10} y={22} width={86} height={26} opacity={0.5} />
        <rect x={14} y={38} width={30} height={3} fill="currentColor" stroke="none" className={styles.accent} />
        <line x1={10} y1={56} x2={96} y2={56} opacity={0.35} />
        <line x1={10} y1={63} x2={78} y2={63} opacity={0.2} />
        <rect x={110} y={22} width={60} height={46} opacity={0.18} />
        <rect x={178} y={22} width={60} height={46} opacity={0.18} />
      </g>

      <g transform="translate(304 26)">
        <rect width={106} height={66} />
        <line x1={0} y1={10} x2={106} y2={10} opacity={0.4} />
        <rect x={8} y={18} width={42} height={18} opacity={0.45} />
        <line x1={8} y1={44} x2={62} y2={44} opacity={0.3} />
        <rect x={8} y={52} width={90} height={8} opacity={0.16} />
      </g>

      <g transform="translate(432 36)">
        <rect width={48} height={56} />
        <line x1={16} y1={7} x2={32} y2={7} opacity={0.5} />
        <rect x={6} y={14} width={36} height={20} opacity={0.4} />
        <line x1={6} y1={40} x2={34} y2={40} opacity={0.3} />
        <line x1={6} y1={46} x2={26} y2={46} opacity={0.2} />
      </g>

      <line x1={36} y1={100} x2={480} y2={100} opacity={0.25} />
      <line x1={36} y1={96} x2={36} y2={100} opacity={0.35} />
      <line x1={480} y1={96} x2={480} y2={100} opacity={0.35} />
    </g>
  )
}

/* 04 — Arabic identity: a glyph with its metrics, plus a wordmark */
function ArabicArt() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1">
      <line x1={140} y1={76} x2={380} y2={76} opacity={0.5} />
      <line x1={140} y1={48} x2={380} y2={48} strokeDasharray="3 5" opacity={0.28} />
      <line x1={140} y1={16} x2={380} y2={16} strokeDasharray="3 5" opacity={0.18} />
      <line x1={140} y1={94} x2={380} y2={94} strokeDasharray="3 5" opacity={0.18} />
      <line x1={206} y1={6} x2={206} y2={98} strokeDasharray="2 5" opacity={0.22} />
      <line x1={316} y1={6} x2={316} y2={98} strokeDasharray="2 5" opacity={0.22} />

      <text
        x={261}
        y={76}
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        style={{ fontFamily: 'var(--f-disp)', fontSize: 78, fontWeight: 600 }}
      >
        ج
      </text>

      <rect x={140} y={74} width={26} height={2} className={styles.accent} stroke="none" />

      <text
        x={90}
        y={76}
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        opacity={0.45}
        style={{ fontFamily: 'var(--f-disp)', fontSize: 32 }}
      >
        براند
      </text>
      <line x1={44} y1={88} x2={136} y2={88} opacity={0.25} />

      <g opacity={0.5}>
        <line x1={380} y1={16} x2={390} y2={16} />
        <line x1={380} y1={48} x2={390} y2={48} />
        <line x1={380} y1={76} x2={390} y2={76} />
      </g>
    </g>
  )
}
