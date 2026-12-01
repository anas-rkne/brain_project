'use client'

import { useRef } from 'react'

import type { WorkCategoryEntry, WorkFilter } from '@/content/work'

import styles from './work-gallery.module.css'

interface CategoryBarProps {
  categories: WorkCategoryEntry[]
  active: WorkFilter
  locale: string
  label: string
  onChange: (category: WorkFilter) => void
}

export function CategoryBar({ categories, active, locale, label, onChange }: CategoryBarProps) {
  const navRef = useRef<HTMLElement>(null)

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    const buttons = Array.from(navRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])
    if (!buttons.length) return
    const current = buttons.findIndex((button) => button === document.activeElement)
    event.preventDefault()

    if (event.key === 'Home') {
      buttons[0].focus()
      return
    }
    if (event.key === 'End') {
      buttons[buttons.length - 1].focus()
      return
    }
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const next = (current + direction + buttons.length) % buttons.length
    buttons[next].focus()
  }

  return (
    <nav
      ref={navRef}
      className={styles.categoryBar}
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          className={styles.catButton}
          data-on={active === category.id}
          aria-pressed={active === category.id}
          onClick={() => onChange(category.id)}
        >
          <span className={styles.catLabel}>{locale === 'ar' ? category.ar : category.en}</span>
          <span className={styles.catCount}>{String(category.count).padStart(2, '0')}</span>
        </button>
      ))}
    </nav>
  )
}
