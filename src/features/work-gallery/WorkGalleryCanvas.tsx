'use client'

import { useEffect, useRef } from 'react'

import type { WorkFilter, WorkProject } from '@/content/work'

import type { GalleryHandle } from './engine/types'

interface WorkGalleryCanvasProps {
  projects: WorkProject[]
  initialCategory: WorkFilter
  handleRef: React.RefObject<GalleryHandle | null>
  className?: string
  onHover: (slug: string | null) => void
  onOpen: (slug: string) => void
  onProgress: (loaded: number, total: number) => void
  onReady: () => void
  onIntroDone: () => void
  onFail: (reason: string) => void
  onLowPower: () => void
}

export default function WorkGalleryCanvas(props: WorkGalleryCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    let handle: GalleryHandle | null = null

    // Layout only. Input type is tracked separately inside the gallery engine so
    // a narrow desktop window still works with a mouse and a wide touch screen
    // still works with a finger.
    const isMobile = window.matchMedia('(max-width: 900px)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const boot = async () => {
      try {
        const { createGallery } = await import('./engine/createGallery')
        if (cancelled) return

        // Each boot gets a fresh canvas. React can re-run this effect on the
        // same DOM node (Strict Mode, Activity, Fast Refresh); reusing a canvas
        // whose WebGL context was released makes the renderer constructor
        // throw "Cannot read properties of null (reading 'precision')".
        const canvas = document.createElement('canvas')
        if (propsRef.current.className) canvas.className = propsRef.current.className
        canvas.setAttribute('aria-hidden', 'true')
        host.appendChild(canvas)

        if (cancelled) {
          canvas.remove()
          return
        }

        handle = createGallery({
          canvas,
          projects: propsRef.current.projects,
          isMobile,
          reducedMotion,
          initialCategory: propsRef.current.initialCategory,
          callbacks: {
            onHover: (slug) => propsRef.current.onHover(slug),
            onOpen: (slug) => propsRef.current.onOpen(slug),
            onProgress: (loaded, total) => propsRef.current.onProgress(loaded, total),
            onReady: () => propsRef.current.onReady(),
            onIntroDone: () => propsRef.current.onIntroDone(),
            onFail: (reason) => propsRef.current.onFail(reason),
            onLowPower: () => propsRef.current.onLowPower(),
          },
        })

        propsRef.current.handleRef.current = handle
      } catch (error) {
        console.warn('[work-gallery] failed to boot', error)
        propsRef.current.onFail('init')
      }
    }

    void boot()

    return () => {
      cancelled = true
      propsRef.current.handleRef.current = null
      handle?.dispose()
      handle = null
      host.replaceChildren()
    }
  }, [])

  return <div ref={hostRef} />
}
