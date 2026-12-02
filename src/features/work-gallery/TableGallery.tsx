'use client'

import Image from 'next/image'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'

import type { WorkImage } from '@/content/work'

import styles from './table-gallery.module.css'

interface TableGalleryProps {
  images: WorkImage[]
  services: string[]
  locale: 'ar' | 'en'
  name: string
  year: number
}

const ROTATIONS = [-1.2, 0.9, 1.4, -0.8, 1.1, -1.3]
const SHIFTS = [0, 42, -16, 24, 30, -20]

const paper = (index: number) => ROTATIONS[index % ROTATIONS.length]
const shift = (index: number) => SHIFTS[index % SHIFTS.length]

export function TableGallery({ images, services, locale, name, year }: TableGalleryProps) {
  const ar = locale === 'ar'
  const tableRef = useRef<HTMLDivElement>(null)
  const printRefs = useRef<(HTMLElement | null)[]>([])
  const lightboxRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const closingRef = useRef(false)
  const rafRef = useRef(0)
  const pointRef = useRef({ x: 0, y: 0, w: 1, h: 1 })
  const [active, setActive] = useState<number | null>(null)

  const service = (index: number) => services[index % services.length]
  const alt = (index: number) => (ar ? images[index].alt.ar : images[index].alt.en)

  /* Entrance: the prints are placed on the table one by one. */
  useEffect(() => {
    const table = tableRef.current
    if (!table) return
    const prints = printRefs.current.filter((node): node is HTMLElement => Boolean(node))
    if (!prints.length) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const mobile = window.matchMedia('(max-width: 900px)').matches
    gsap.set(prints, { autoAlpha: 0, y: -26, rotate: 0, scale: 0.985 })

    let played = false
    const play = () => {
      if (played) return
      played = true
      gsap.to(prints, {
        autoAlpha: 1,
        y: (index: number) => (mobile ? 0 : shift(index)),
        rotate: (index: number) => (mobile ? paper(index) * 0.5 : paper(index)),
        scale: 1,
        duration: 0.8,
        stagger: 0.09,
        ease: 'power3.out',
        onComplete: () => {
          gsap.set(prints, { clearProps: 'transform,opacity,visibility' })
        },
      })
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        observer.disconnect()
        play()
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
    )
    observer.observe(table)

    return () => {
      observer.disconnect()
      gsap.killTweensOf(prints)
    }
  }, [])

  /* Parallax: three layers move at different speeds over the table. */
  useEffect(() => {
    const table = tableRef.current
    if (!table) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.matchMedia('(max-width: 900px)').matches) return

    let frame = 0
    const update = () => {
      frame = 0
      const rect = table.getBoundingClientRect()
      const viewport = window.innerHeight
      const distance = (viewport / 2 - (rect.top + rect.height / 2)) / (viewport + rect.height)
      const progress = Math.max(-0.5, Math.min(0.5, distance))
      table.style.setProperty('--par-surface', `${progress * 5}px`)
      table.style.setProperty('--par-prints', `${progress * 12}px`)
      table.style.setProperty('--par-meta', `${progress * 8}px`)
    }
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  /* Studio lamp: the shadows follow the pointer like a desk light. */
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const table = tableRef.current
    if (!table) return
    const rect = table.getBoundingClientRect()
    pointRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    }
    if (rafRef.current) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0
      const tableNode = tableRef.current
      if (!tableNode) return
      const { x, y, w, h } = pointRef.current
      tableNode.style.setProperty('--lamp-x', `${x}px`)
      tableNode.style.setProperty('--lamp-y', `${y}px`)
      tableNode.style.setProperty('--lx', String(((x / w) - 0.5) * 6))
      tableNode.style.setProperty('--ly', String(14 + ((y / h) - 0.5) * 6))
    })
  }

  const close = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    lightboxRef.current?.setAttribute('data-closing', 'true')
    window.setTimeout(() => {
      closingRef.current = false
      setActive(null)
    }, 220)
  }, [])

  useEffect(() => {
    if (active === null) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [active, close])

  const activeImage = active === null ? null : images[active]

  return (
    <div
      className={styles.table}
      ref={tableRef}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        const table = tableRef.current
        if (!table) return
        table.style.setProperty('--lx', '0')
        table.style.setProperty('--ly', '14')
      }}
    >
      <span className={styles.lamp} aria-hidden />
      <span className={styles.crop} data-corner="tl" aria-hidden />
      <span className={styles.crop} data-corner="tr" aria-hidden />
      <span className={styles.crop} data-corner="bl" aria-hidden />
      <span className={styles.crop} data-corner="br" aria-hidden />

      <div className={styles.meta}>
        <span>STUDIO TABLE / {name.toUpperCase()}</span>
        <span>
          {String(images.length).padStart(2, '0')} PRINTS — 300 GSM
        </span>
        <span>
          {year} / AUH
        </span>
      </div>
      <span className={styles.ruler} aria-hidden />

      <div className={styles.prints}>
        {images.map((image, index) => (
          <figure
            className={styles.print}
            key={image.src}
            ref={(node) => {
              printRefs.current[index] = node
            }}
            style={
              {
                '--rot': `${paper(index)}deg`,
                '--shift': `${shift(index)}px`,
              } as CSSProperties
            }
          >
            <button
              type="button"
              className={styles.printButton}
              onClick={() => setActive(index)}
              aria-haspopup="dialog"
              aria-label={`${alt(index)} — ${service(index)}`}
            >
              <span className={styles.tab} aria-hidden>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className={styles.paper}>
                <Image
                  src={image.src}
                  alt={alt(index)}
                  width={image.width}
                  height={image.height}
                  sizes="(max-width: 900px) 92vw, 45vw"
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              </span>
            </button>
            <figcaption className={styles.caption}>
              <span>{service(index)}</span>
              <span>PRINT {String(index + 1).padStart(2, '0')}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {activeImage !== null &&
        active !== null &&
        createPortal(
          <div
            className={styles.lightbox}
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={alt(active)}
            onClick={close}
          >
            <figure
              className={styles.lightboxPanel}
              style={{ '--ar': activeImage.width / activeImage.height } as CSSProperties}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={styles.lightboxPaper}>
                <Image
                  src={activeImage.src}
                  alt={alt(active)}
                  width={activeImage.width}
                  height={activeImage.height}
                  sizes="92vw"
                />
              </div>
              <figcaption className={styles.lightboxBar}>
                <span>
                  {String(active + 1).padStart(2, '0')} / {service(active)}
                </span>
                <button
                  type="button"
                  className={styles.lightboxClose}
                  onClick={close}
                  aria-label={ar ? 'إغلاق' : 'Close'}
                  ref={closeRef}
                >
                  ✕
                </button>
              </figcaption>
            </figure>
          </div>,
          document.body,
        )}
    </div>
  )
}
