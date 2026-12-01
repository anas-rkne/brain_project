import type { WorkFilter } from '@/content/work'

export function workHref(locale: string, category: WorkFilter = 'all') {
  return category === 'all' ? `/${locale}/work` : `/${locale}/work?category=${category}`
}

export function indexHref(locale: string, category: WorkFilter = 'all') {
  return category === 'all'
    ? `/${locale}/work?view=index`
    : `/${locale}/work?view=index&category=${category}`
}
