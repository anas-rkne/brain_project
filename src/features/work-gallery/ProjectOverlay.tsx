'use client'

import Link from 'next/link'

import {
  getProjectIndex,
  projectCategoryLabel,
  type WorkProject,
} from '@/content/work'

import styles from './work-gallery.module.css'

interface ProjectOverlayProps {
  project: WorkProject
  locale: string
  viewLabel: string
}

export function ProjectOverlay({ project, locale, viewLabel }: ProjectOverlayProps) {
  const index = getProjectIndex(project.slug)
  const name = locale === 'ar' ? project.nameAr : project.name

  return (
    <div className={styles.overlay} role="status" aria-live="polite">
      <span className={styles.overlayIndex}>{String(index + 1).padStart(2, '0')}</span>
      <h2 className={styles.overlayName}>{name}</h2>
      <p className={styles.overlayMeta}>
        {projectCategoryLabel(project, locale)} · {project.year}
        {project.sector ? ` · ${project.sector}` : ''}
      </p>
      <Link className={styles.overlayCta} href={`/${locale}/work/${project.slug}`}>
        {viewLabel}
        <span aria-hidden>↗</span>
      </Link>
    </div>
  )
}
