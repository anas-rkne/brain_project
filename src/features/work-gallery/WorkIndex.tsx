import Image from 'next/image'
import Link from 'next/link'

import {
  filterWorkProjects,
  getProjectIndex,
  projectCategoryLabel,
  type WorkCategoryEntry,
  type WorkFilter,
  type WorkProject,
} from '@/content/work'
import type { Dictionary } from '@/lib/i18n/dictionaries'

import { indexHref, workHref } from './links'
import styles from './work-gallery.module.css'

interface WorkIndexProps {
  projects: WorkProject[]
  categories: WorkCategoryEntry[]
  locale: string
  dict: Dictionary['work']
  active: WorkFilter
  variant?: 'full' | 'screen-reader'
}

export function WorkIndex({
  projects,
  categories,
  locale,
  dict,
  active,
  variant = 'full',
}: WorkIndexProps) {
  const filtered = filterWorkProjects(active)

  if (variant === 'screen-reader') {
    return (
      <nav className={styles.srOnly} aria-label={dict.allProjects}>
        <h2>{dict.allProjects}</h2>
        <ul>
          {projects.map((project) => (
            <li key={project.slug}>
              <Link href={`/${locale}/work/${project.slug}`}>
                {locale === 'ar' ? project.nameAr : project.name} — {project.year}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    )
  }

  return (
    <div className={styles.indexPage}>
      <header className={styles.indexHead}>
        <div>
          <p className={styles.indexKicker}>{dict.kicker}</p>
          <h1 className={styles.indexTitle}>{dict.title}</h1>
        </div>
        <div className={styles.indexHeadSide}>
          <p className={styles.indexCount}>
            <b>{String(filtered.length).padStart(2, '0')}</b>
            <span>{dict.projectsWord}</span>
          </p>
          <Link className={styles.indexBack} href={workHref(locale, active)}>
            {dict.threeDView}
            <span aria-hidden>↗</span>
          </Link>
        </div>
      </header>

      <nav className={styles.indexFilters} aria-label={dict.filterLabel}>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={indexHref(locale, category.id)}
            data-on={active === category.id}
            aria-current={active === category.id ? 'page' : undefined}
          >
            {locale === 'ar' ? category.ar : category.en}
            <span>{String(category.count).padStart(2, '0')}</span>
          </Link>
        ))}
      </nav>

      {filtered.length === 0 ? (
        <p className={styles.indexEmpty}>{dict.empty}</p>
      ) : (
        <ol className={styles.indexGrid}>
          {filtered.map((project) => {
            const index = getProjectIndex(project.slug)
            const name = locale === 'ar' ? project.nameAr : project.name
            return (
              <li key={project.slug}>
                <Link className={styles.indexCard} href={`/${locale}/work/${project.slug}`}>
                  <span className={styles.indexThumb}>
                    <Image
                      src={project.cover.src}
                      alt={locale === 'ar' ? project.cover.alt.ar : project.cover.alt.en}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw"
                      loading="lazy"
                    />
                  </span>
                  <span className={styles.indexRow}>
                    <span className={styles.indexNo}>{String(index + 1).padStart(2, '0')}</span>
                    <span className={styles.indexName}>{name}</span>
                    <span className={styles.indexMeta}>
                      {projectCategoryLabel(project, locale)} · {project.year}
                    </span>
                    <span className={styles.indexArrow} aria-hidden>
                      ↗
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
