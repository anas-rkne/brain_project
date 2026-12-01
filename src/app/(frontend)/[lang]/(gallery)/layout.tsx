import { notFound } from 'next/navigation'

import { isLocale } from '@/lib/i18n/config'

type GalleryLayoutProps = {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}

/**
 * The work gallery is a full-screen experience: no global header, footer,
 * floating dock or intro preloader. The gallery renders its own chrome.
 */
export default async function GalleryLayout({ children, params }: GalleryLayoutProps) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  return <main id="main">{children}</main>
}
