import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import {
  filterWorkProjects,
  resolveWorkFilter,
  workCategories,
  workProjects,
} from '@/content/work'
import { WorkChrome } from '@/features/work-gallery/WorkChrome'
import { WorkGalleryView } from '@/features/work-gallery/WorkGalleryView'
import { WorkIndex } from '@/features/work-gallery/WorkIndex'
import styles from '@/features/work-gallery/work-gallery.module.css'
import { isLocale, locales } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'

type WorkPageProps = {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ category?: string | string[]; view?: string | string[] }>
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://brainmedia.ae'

// The gallery reads `category` and `view` from the query string, so the route
// renders per request instead of prerendering a static shell.
export const instant = false

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: WorkPageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}

  const dict = getDictionary(lang)
  const featured = workProjects.find((project) => project.featured) ?? workProjects[0]

  return {
    title: dict.work.title,
    description:
      lang === 'ar'
        ? 'أرشيف برين ميديا: ٥٤ مشروع هوية وبراندينغ ومحتوى وإنتاج ومواقع — من ٢٠٢٤ إلى ٢٠٢٦.'
        : 'The Brain Media archive: 54 identity, branding, content, production and web projects — 2024 to 2026.',
    alternates: {
      canonical: `/${lang}/work`,
      languages: { ar: '/ar/work', en: '/en/work' },
    },
    openGraph: {
      type: 'website',
      locale: lang === 'ar' ? 'ar_AE' : 'en_AE',
      title: dict.work.title,
      description: dict.work.kicker,
      images: [
        {
          url: featured.cover.srcLarge,
          width: featured.cover.widthLarge,
          height: featured.cover.heightLarge,
        },
      ],
    },
  }
}

export default async function WorkPage({ params, searchParams }: WorkPageProps) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  const query = await searchParams
  const category = resolveWorkFilter(query.category)
  const view = query.view === 'index' ? 'index' : '3d'
  const dict = getDictionary(lang)
  const filtered = filterWorkProjects(category)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: dict.work.title,
    description: dict.work.kicker,
    url: `${SITE_URL}/${lang}/work`,
    inLanguage: lang === 'ar' ? 'ar' : 'en',
    hasPart: filtered.map((project) => ({
      '@type': 'CreativeWork',
      name: project.name,
      url: `${SITE_URL}/${lang}/work/${project.slug}`,
      dateCreated: String(project.year),
      genre: project.category,
    })),
  }

  return (
    <div className={styles.page} data-view={view}>
      <h1 className={styles.srOnly}>{dict.work.title}</h1>

      <WorkChrome
        locale={lang}
        dict={dict.work}
        total={filtered.length}
        category={category}
        view={view}
      />

      {view === 'index' ? (
        <WorkIndex
          projects={workProjects}
          categories={workCategories}
          locale={lang}
          dict={dict.work}
          active={category}
          variant="full"
        />
      ) : (
        <>
          <WorkGalleryView
            projects={workProjects}
            categories={workCategories}
            initialCategory={category}
            locale={lang}
            dict={dict.work}
          />
          <WorkIndex
            projects={workProjects}
            categories={workCategories}
            locale={lang}
            dict={dict.work}
            active={category}
            variant="screen-reader"
          />
        </>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  )
}
