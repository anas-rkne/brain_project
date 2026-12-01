'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import { projectCategoryLabel, type WorkProject } from '@/content/work'

import styles from './work-gallery.module.css'

interface MobileSheetProps {
  project: WorkProject
  locale: string
  viewLabel: string
  closeLabel: string
  onClose: () => void
}

export function MobileSheet({ project, locale, viewLabel, closeLabel, onClose }: MobileSheetProps) {
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startY = useRef<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = previous
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const name = locale === 'ar' ? project.nameAr : project.name

  return (
    <div className={styles.sheetRoot} role="dialog" aria-modal="true" aria-labelledby="work-sheet-title">
      <button type="button" className={styles.sheetBackdrop} onClick={onClose} aria-label={closeLabel} />
      <div
        className={styles.sheet}
        data-dragging={dragging}
        style={{ transform: `translateY(${dragY}px)` }}
        onPointerDown={(event) => {
          startY.current = event.clientY
          setDragging(true)
        }}
        onPointerMove={(event) => {
          if (startY.current === null) return
          const delta = event.clientY - startY.current
          setDragY(Math.max(0, delta))
        }}
        onPointerUp={() => {
          if (dragY > 90) {
            onClose()
            return
          }
          setDragY(0)
          setDragging(false)
          startY.current = null
        }}
        onPointerCancel={() => {
          setDragY(0)
          setDragging(false)
          startY.current = null
        }}
      >
        <span className={styles.sheetHandle} aria-hidden />
        <div className={styles.sheetHead}>
          <div>
            <p className={styles.sheetMeta}>
              {projectCategoryLabel(project, locale)} · {project.year}
            </p>
            <h2 className={styles.sheetTitle} id="work-sheet-title">
              {name}
            </h2>
          </div>
          <button ref={closeRef} type="button" className={styles.sheetClose} onClick={onClose} aria-label={closeLabel}>
            ✕
          </button>
        </div>

        <div className={styles.sheetMedia}>
          <Image
            src={project.cover.srcLarge}
            alt={locale === 'ar' ? project.cover.alt.ar : project.cover.alt.en}
            fill
            sizes="100vw"
            priority
          />
        </div>

        <Link className={styles.sheetCta} href={`/${locale}/work/${project.slug}`}>
          {viewLabel}
          <span aria-hidden>↗</span>
        </Link>
      </div>
    </div>
  )
}
