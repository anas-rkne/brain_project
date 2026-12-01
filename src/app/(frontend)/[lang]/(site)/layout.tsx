import { notFound } from 'next/navigation'

import { FloatingDock } from '@/components/layout/FloatingDock'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Preloader } from '@/features/preloader/Preloader'
import { isLocale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'

type SiteLayoutProps = {
  children: React.ReactNode
  params: Promise<{ lang: string }>
}

export default async function SiteLayout({ children, params }: SiteLayoutProps) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  const dict = getDictionary(lang)

  return (
    <>
      <SiteHeader locale={lang} dict={dict} />
      <main id="main">{children}</main>
      <SiteFooter locale={lang} dict={dict} />

      <FloatingDock locale={lang} quoteLabel={dict.footer.quote} />
      <Preloader />
    </>
  )
}
