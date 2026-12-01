import Link from 'next/link'

import type { WorkFilter } from '@/content/work'
import { workProjects } from '@/content/work'
import type { Dictionary } from '@/lib/i18n/dictionaries'

import { AudioToggle } from './AudioToggle'
import { indexHref, workHref } from './links'
import styles from './work-gallery.module.css'

interface WorkChromeProps {
  locale: string
  dict: Dictionary['work']
  total: number
  category: WorkFilter
  view: '3d' | 'index'
}

export function WorkChrome({ locale, dict, total, category, view }: WorkChromeProps) {
  return (
    <header className={styles.chrome}>
      <Link className={styles.back} href={`/${locale}`}>
        <span aria-hidden>←</span>
        {dict.home}
      </Link>

      <div className={styles.brand} aria-hidden="true">
        <span>BRAIN MEDIA</span>
        <i>/</i>
        <span>WORK</span>
        <em>2024—2026</em>
      </div>

      <div className={styles.chromeTools}>
        <span className={styles.chromeCount}>
          {String(total).padStart(2, '0')} <i>/</i>{' '}
          {String(workProjects.length).padStart(2, '0')}
        </span>
        <Link
          className={styles.chromeToggle}
          href={view === 'index' ? workHref(locale, category) : indexHref(locale, category)}
        >
          {view === 'index' ? dict.threeDView : dict.indexView}
        </Link>
        <AudioToggle labels={{ on: dict.soundOn, off: dict.soundOff }} />
      </div>
    </header>
  )
}
