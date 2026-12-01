'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  findWorkProject,
  type WorkCategoryEntry,
  type WorkFilter,
  type WorkProject,
} from '@/content/work'
import type { Dictionary } from '@/lib/i18n/dictionaries'

import { CategoryBar } from './CategoryBar'
import { MobileSheet } from './MobileSheet'
import { ProjectOverlay } from './ProjectOverlay'
import type { GalleryHandle } from './engine/types'
import styles from './work-gallery.module.css'

const WorkGalleryCanvas = dynamic(() => import('./WorkGalleryCanvas'), {
  ssr: false,
})

interface WorkGalleryViewProps {
  projects: WorkProject[]
  categories: WorkCategoryEntry[]
  initialCategory: WorkFilter
  locale: string
  dict: Dictionary['work']
}

export function WorkGalleryView({
  projects,
  categories,
  initialCategory,
  locale,
  dict,
}: WorkGalleryViewProps) {
  const router = useRouter()
  const handleRef = useRef<GalleryHandle | null>(null)
  const cursorRef = useRef<HTMLDivElement>(null)

  const [activeCategory, setActiveCategory] = useState<WorkFilter>(initialCategory)
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null)
  const [sheetSlug, setSheetSlug] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(0)
  const [total, setTotal] = useState(projects.length)
  const [ready, setReady] = useState(false)
  const [introDone, setIntroDone] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [hintDismissed, setHintDismissed] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(max-width: 900px)')
    const update = () => setIsMobile(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!ready) return
    const timer = window.setTimeout(() => setHintDismissed(true), 8000)
    const dismiss = () => setHintDismissed(true)
    window.addEventListener('pointermove', dismiss, { once: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', dismiss)
    }
  }, [ready])

  useEffect(() => {
    if (!hoveredSlug) return
    const move = (event: PointerEvent) => {
      const node = cursorRef.current
      if (!node) return
      node.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [hoveredSlug])

  const onOpen = useCallback(
    (slug: string) => {
      const mobileNow = window.matchMedia('(max-width: 900px)').matches
      if (mobileNow) {
        setSheetSlug(slug)
        return
      }
      router.push(`/${locale}/work/${slug}`)
    },
    [locale, router],
  )

  const onCategory = useCallback(
    (category: WorkFilter) => {
      setActiveCategory(category)
      setHoveredSlug(null)
      handleRef.current?.setCategory(category)

      const params = new URLSearchParams(window.location.search)
      if (category === 'all') params.delete('category')
      else params.set('category', category)
      const query = params.toString()
      router.replace(`/${locale}/work${query ? `?${query}` : ''}`, { scroll: false })
    },
    [locale, router],
  )

  const hoveredProject = hoveredSlug ? findWorkProject(hoveredSlug) : undefined
  const sheetProject = sheetSlug ? findWorkProject(sheetSlug) : undefined

  if (failed) {
    return (
      <div className={styles.fallback}>
        <p>{dict.unsupported}</p>
        <a href={`/${locale}/work?view=index`}>{dict.openIndex}</a>
      </div>
    )
  }

  return (
    <>
      <WorkGalleryCanvas
        className={styles.canvas}
        projects={projects}
        initialCategory={initialCategory}
        handleRef={handleRef}
        onHover={setHoveredSlug}
        onOpen={onOpen}
        onProgress={(count, countTotal) => {
          setLoaded(count)
          setTotal(countTotal)
        }}
        onReady={() => setReady(true)}
        onIntroDone={() => setIntroDone(true)}
        onFail={setFailed}
        onLowPower={() => undefined}
      />

      <div className={styles.loading} data-hidden={ready} aria-hidden={ready}>
        <span className={styles.loadingMark}>BRAIN MEDIA</span>
        <span className={styles.loadingText}>{dict.loading}</span>
        <span className={styles.loadingCount}>
          {String(loaded).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
        <span className={styles.loadingBar}>
          <i style={{ transform: `scaleX(${total ? loaded / total : 0})` }} />
        </span>
      </div>

      {ready && !introDone && (
        <button
          type="button"
          className={styles.skip}
          onClick={() => {
            handleRef.current?.skipIntro()
            setIntroDone(true)
          }}
        >
          {dict.skip}
          <span aria-hidden>↓</span>
        </button>
      )}

      {hoveredProject && !isMobile && (
        <ProjectOverlay project={hoveredProject} locale={locale} viewLabel={dict.viewProject} />
      )}

      {ready && introDone && !hoveredProject && !hintDismissed && (
        <p className={styles.hint}>{isMobile ? dict.hintTouch : dict.hint}</p>
      )}

      <CategoryBar
        categories={categories}
        active={activeCategory}
        locale={locale}
        label={dict.filterLabel}
        onChange={onCategory}
      />

      <div
        ref={cursorRef}
        className={styles.cursor}
        data-on={Boolean(hoveredProject) && !isMobile}
        aria-hidden="true"
      >
        {locale === 'ar' ? 'عرض' : 'VIEW'}
      </div>

      {sheetProject && (
        <MobileSheet
          project={sheetProject}
          locale={locale}
          viewLabel={dict.viewProject}
          closeLabel={dict.close}
          onClose={() => setSheetSlug(null)}
        />
      )}
    </>
  )
}
