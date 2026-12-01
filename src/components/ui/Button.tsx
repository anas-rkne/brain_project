import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils/cn'

type ButtonVariant = 'primary' | 'ghost'

interface ButtonProps {
  children: ReactNode
  href?: string
  type?: 'button' | 'submit'
  variant?: ButtonVariant
  className?: string
  disabled?: boolean
}

const base =
  'inline-flex h-11 items-center justify-center gap-2.5 border border-transparent px-5 text-[13px] font-semibold transition-[background-color,border-color,color,transform] duration-200 ease-[var(--ease-machine)] active:translate-y-px disabled:pointer-events-none disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-yellow text-[#0a0a0a] hover:bg-[#efd21f]',
  ghost: 'border-white/15 text-txt hover:border-yellow hover:text-yellow',
}

export function Button({ children, href, type = 'button', variant = 'primary', className, disabled }: ButtonProps) {
  const classes = cn(base, variants[variant], className)

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} className={classes} disabled={disabled}>
      {children}
    </button>
  )
}
