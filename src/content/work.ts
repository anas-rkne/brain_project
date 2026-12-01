import raw from './work-data.json'

export type WorkCategory = 'identity' | 'content' | 'digital'
export type WorkFilter = 'all' | 'featured' | WorkCategory

export interface WorkImage {
  src: string
  width: number
  height: number
  alt: { ar: string; en: string }
}

export interface WorkCover extends WorkImage {
  srcLarge: string
  widthLarge: number
  heightLarge: number
}

export interface WorkLayout {
  x: number
  y: number
  z: number
  width: number
  opacity: number
}

export interface WorkProject {
  slug: string
  name: string
  nameAr: string
  category: WorkCategory
  year: number
  sector: string
  location: string
  services: string[]
  featured: boolean
  website: string | null
  cover: WorkCover
  gallery: WorkImage[]
  story: { ar: string; en: string }
  layout: WorkLayout
}

export interface WorkCategoryEntry {
  id: WorkFilter
  ar: string
  en: string
  count: number
}

interface WorkData {
  generatedAt: string
  ref: { width: number; height: number; cols: number; rows: number }
  counts: Record<string, number>
  failures: Array<{ slug: string; reason: string }>
  categories: WorkCategoryEntry[]
  projects: WorkProject[]
}

const data = raw as unknown as WorkData

export const workProjects = data.projects
export const workCategories = data.categories
export const workCounts = data.counts
export const workRef = data.ref
export const workGeneratedAt = data.generatedAt

const projectBySlug = new Map(workProjects.map((project) => [project.slug, project]))

export function findWorkProject(slug: string): WorkProject | undefined {
  return projectBySlug.get(slug)
}

export function isWorkFilter(value: string | undefined | null): value is WorkFilter {
  return value === 'all' || value === 'featured' || value === 'identity' || value === 'content' || value === 'digital'
}

export function resolveWorkFilter(value: string | string[] | undefined): WorkFilter {
  const first = Array.isArray(value) ? value[0] : value
  return isWorkFilter(first) ? first : 'all'
}

export function filterWorkProjects(filter: WorkFilter): WorkProject[] {
  if (filter === 'all') return workProjects
  if (filter === 'featured') return workProjects.filter((project) => project.featured)
  return workProjects.filter((project) => project.category === filter)
}

export function getProjectIndex(slug: string): number {
  return workProjects.findIndex((project) => project.slug === slug)
}

export function getNextProject(slug: string): WorkProject {
  const index = getProjectIndex(slug)
  return workProjects[(index + 1 + workProjects.length) % workProjects.length]
}

export function getPrevProject(slug: string): WorkProject {
  const index = getProjectIndex(slug)
  return workProjects[(index - 1 + workProjects.length) % workProjects.length]
}

export function categoryLabel(filter: WorkFilter, locale: string): string {
  const entry = workCategories.find((category) => category.id === filter)
  if (!entry) return filter
  return locale === 'ar' ? entry.ar : entry.en
}

export function projectCategoryLabel(project: WorkProject, locale: string): string {
  const entry = workCategories.find((category) => category.id === project.category)
  if (!entry) return project.category
  return locale === 'ar' ? entry.ar : entry.en
}

export const workCategoryIds: WorkFilter[] = workCategories.map((category) => category.id)
