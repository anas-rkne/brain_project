import Link from 'next/link'

import { MobileMenu } from '@/components/layout/MobileMenu'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionaries'

interface SiteHeaderProps {
  locale: Locale
  dict: Dictionary
}

export function SiteHeader({ locale, dict }: SiteHeaderProps) {
  return (
    <header className="fixed inset-x-0 top-[18px] z-[90] flex justify-center px-3.5">
      <div className="pointer-events-auto relative flex h-[62px] w-full max-w-[950px] items-center gap-3.5 border border-white/12 bg-[#0d0d0d] py-1.5 pe-1.5 ps-5 motion-safe:animate-[nav-in_0.9s_var(--ease-paper)_0.45s_both]">
        <Link href={`/${locale}`} className="flex flex-none items-center gap-2.5" aria-label="Brain Media">
          <span className="grid size-[24px] place-items-center bg-yellow font-latin text-[12px] font-bold text-[#0a0a0a]">
            B
          </span>
          <span className="font-latin text-[13.5px] font-bold leading-none tracking-[0.02em] text-txt">
            BRAIN MEDIA
            <small className="mt-[3px] block font-mono text-[7.5px] font-normal tracking-[0.28em] text-muted">
              BRAND FACTORY · AUH
            </small>
          </span>
        </Link>

        <nav aria-label={dict.nav.ariaLabel} className="hidden flex-1 items-center justify-center gap-0.5 lg:flex">
          {dict.nav.links.map((link) => (
            <Link
              key={link.href}
              href={`/${locale}${link.href}`}
              className="relative px-3 py-2.5 text-[13.5px] text-[#c8c6bf] transition-colors duration-200 ease-[var(--ease-machine)] before:absolute before:start-0.5 before:top-1/2 before:size-1 before:-translate-y-1/2 before:scale-0 before:bg-yellow before:transition-transform before:duration-200 hover:text-white hover:before:scale-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Link
          href={`/${locale}#contact`}
          className="group relative hidden h-[50px] flex-none items-center gap-2.5 border border-yellow bg-yellow px-[22px] text-[13px] font-bold text-[#0a0a0a] transition-colors duration-200 ease-[var(--ease-machine)] hover:bg-[#efd21f] sm:inline-flex"
        >
          {dict.nav.cta}
          <span aria-hidden className="transition-transform duration-200 group-hover:-translate-x-1">←</span>
        </Link>

        <MobileMenu
          locale={locale}
          links={dict.nav.links}
          cta={dict.nav.cta}
          labels={{ menu: dict.common.menu, close: dict.common.close, navigation: dict.nav.ariaLabel }}
        />
      </div>
    </header>
  )
}
