import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  findWorkProject,
  getNextProject,
  getPrevProject,
  getProjectIndex,
  projectCategoryLabel,
  workProjects,
} from '@/content/work'
import styles from '@/features/work-gallery/work-detail.module.css'
import { isLocale, locales } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'

type ProjectPageProps = {
  params: Promise<{ lang: string; slug: string }>
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://brainmedia.ae'

// `params` is read at the top of the page, so the route cannot produce a
// URL-independent App Shell. Opt it out of instant-navigation validation and
// let the navigation block until the project is rendered (same choice as the
// gallery listing page).
export const instant = false

export function generateStaticParams() {
  return locales.flatMap((lang) => workProjects.map((project) => ({ lang, slug: project.slug })))
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLocale(lang)) return {}

  const project = findWorkProject(slug)
  if (!project) return {}

  const name = lang === 'ar' ? project.nameAr : project.name
  const description = project.story[lang === 'ar' ? 'ar' : 'en']

  return {
    title: name,
    description,
    alternates: {
      canonical: `/${lang}/work/${slug}`,
      languages: { ar: `/ar/work/${slug}`, en: `/en/work/${slug}` },
    },
    openGraph: {
      type: 'article',
      locale: lang === 'ar' ? 'ar_AE' : 'en_AE',
      title: name,
      description,
      images: [
        {
          url: project.cover.srcLarge,
          width: project.cover.widthLarge,
          height: project.cover.heightLarge,
          alt: lang === 'ar' ? project.cover.alt.ar : project.cover.alt.en,
        },
      ],
    },
  }
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { lang, slug } = await params
  if (!isLocale(lang)) notFound()

  const project = findWorkProject(slug)
  if (!project) notFound()

  const dict = getDictionary(lang)
  const copy = dict.work.detail
  const locale = lang === 'ar' ? 'ar' : 'en'
  const name = locale === 'ar' ? project.nameAr : project.name
  const altName = locale === 'ar' ? project.name : project.nameAr
  const index = getProjectIndex(project.slug)
  const prev = getPrevProject(project.slug)
  const next = getNextProject(project.slug)
  const workHref = `/${lang}/work?category=${project.category}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.name,
    alternateName: project.nameAr,
    url: `${SITE_URL}/${lang}/work/${project.slug}`,
    image: `${SITE_URL}${project.cover.srcLarge}`,
    description: project.story[locale],
    dateCreated: String(project.year),
    genre: project.category,
    keywords: project.services.join(', '),
  }

  return (
    <article className={styles.page}>
      <header className={styles.topbar}>
        <Link className={styles.topLink} href={workHref}>
          <span aria-hidden>←</span>
          {copy.backToWork}
        </Link>

        <div className={styles.crumb} aria-hidden="true">
          <span>{projectCategoryLabel(project, locale)}</span>
          <i>/</i>
          <span>{String(index + 1).padStart(2, '0')}</span>
        </div>

        <Link className={styles.topLink} href={`/${lang}`}>
          {dict.work.home}
        </Link>
      </header>

      <section className={styles.hero} aria-labelledby="project-title">
        <div className={styles.heroMedia}>
          <Image
            src={project.cover.srcLarge}
            alt={locale === 'ar' ? project.cover.alt.ar : project.cover.alt.en}
            fill
            sizes="100vw"
            priority
          />
        </div>
        <div className={styles.heroShade} aria-hidden="true" />
        <div className={styles.heroInner}>
          <p className={styles.kicker}>
            {projectCategoryLabel(project, locale)} · {project.year}
          </p>
          <h1 className={styles.title} id="project-title">
            {name}
          </h1>
          {altName && altName !== name && <p className={styles.nameAlt}>{altName}</p>}
        </div>
      </section>

      <section className={styles.body}>
        <div>
          <h2 className={styles.storyTitle}>{copy.story}</h2>
          <p className={styles.storyText}>{project.story[locale]}</p>
          {project.website && (
            <a className={styles.website} href={project.website} target="_blank" rel="noreferrer">
              {copy.website}
              <span aria-hidden>↗</span>
            </a>
          )}
        </div>

        <dl className={styles.metaList}>
          <div className={styles.metaItem}>
            <dt>{copy.sector}</dt>
            <dd>{project.sector}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>{copy.year}</dt>
            <dd>{project.year}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>{copy.location}</dt>
            <dd>{project.location}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>{copy.overview}</dt>
            <dd>{project.name}</dd>
          </div>
          <div className={`${styles.metaItem} ${styles.services}`}>
            <dt>{copy.services}</dt>
            <dd>{project.services.join(' · ')}</dd>
          </div>
        </dl>
      </section>

      <section className={styles.gallerySection} aria-labelledby="project-gallery">
        <div className={styles.sectionHead}>
          <h2 id="project-gallery">{copy.gallery}</h2>
          <span>{String(project.gallery.length).padStart(2, '0')}</span>
        </div>
        <div className={styles.gallery}>
          {project.gallery.map((image, imageIndex) => (
            <figure className={styles.plate} key={image.src}>
              <Image
                src={image.src}
                alt={locale === 'ar' ? image.alt.ar : image.alt.en}
                width={image.width}
                height={image.height}
                sizes={
                  imageIndex === 0
                    ? '(max-width: 900px) 100vw, 1440px'
                    : '(max-width: 900px) 100vw, 50vw'
                }
                loading={imageIndex === 0 ? 'eager' : 'lazy'}
              />
            </figure>
          ))}
        </div>
      </section>

      <nav className={styles.pager} aria-label={dict.work.allProjects}>
        <Link className={styles.pagerLink} href={`/${lang}/work/${prev.slug}`}>
          <span className={styles.pagerLabel}>← {dict.work.prev}</span>
          <span className={styles.pagerName}>{locale === 'ar' ? prev.nameAr : prev.name}</span>
        </Link>
        <Link className={styles.pagerLink} href={`/${lang}/work/${next.slug}`}>
          <span className={styles.pagerLabel}>{dict.work.next} →</span>
          <span className={styles.pagerName}>{locale === 'ar' ? next.nameAr : next.name}</span>
        </Link>
      </nav>

      <footer className={styles.foot}>
        <Link className={styles.footLink} href={workHref}>
          ← {copy.backToWork}
        </Link>
        <Link className={styles.footLink} href={`/${lang}#contact`}>
          {dict.footer.call.talk} ↗
        </Link>
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </article>
  )
}
