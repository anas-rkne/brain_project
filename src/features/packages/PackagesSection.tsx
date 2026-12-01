'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

import type { SectionsContent } from '@/content/sections'

import styles from './packages.module.css'

interface PackagesSectionProps {
  data: SectionsContent['packages']
  locale: string
}

function FamilyIcon({ id }: { id: string }) {
  if (id === 'web') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d="M4 9h16v11H4zM4 9l2-5h12l2 5M9 20v-6h6v6" />
      </svg>
    )
  }

  if (id === 'identity') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <circle cx="12" cy="9" r="5.5" />
        <path d="M8.5 13.5 7 21h10l-1.5-7.5" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="m12 3.5 4 4M12 20.5l-4-4" />
    </svg>
  )
}

/**
 * (06) Packages — the package archive.
 * Three family files, one hanging folder, one spec sheet.
 * The folder sways on a brass rail; the sheet changes with the package.
 */
export function PackagesSection({ data, locale }: PackagesSectionProps) {
  const rtl = locale === 'ar'
  const [familyIndex, setFamilyIndex] = useState(0)
  const [selected, setSelected] = useState(data.families[0].items[0].code)
  const [revision, setRevision] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const boardRef = useRef<HTMLDivElement>(null)

  const family = data.families[familyIndex]
  const item = family.items.find((entry) => entry.code === selected) ?? family.items[0]
  const total = data.families.reduce((sum, entry) => sum + entry.items.length, 0)

  const chooseFamily = (index: number) => {
    if (index === familyIndex) return
    setFamilyIndex(index)
    setSelected(data.families[index].items[0].code)
    setRevision((current) => current + 1)
  }

  const chooseItem = (code: string) => {
    if (code === selected) return
    setSelected(code)
    setRevision((current) => current + 1)
  }

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = data.families.length - 1
    let next: number | null = null

    if (event.key === 'ArrowRight') next = rtl ? (index === 0 ? last : index - 1) : index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = rtl ? (index === last ? 0 : index + 1) : index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last

    if (next === null) return
    event.preventDefault()
    chooseFamily(next)
    tabRefs.current[next]?.focus()
  }

  const requestPackage = (name: string) => {
    window.dispatchEvent(new CustomEvent('bm:package', { detail: name }))
  }

  /* Pause the ambient sway and dot drift when the board is off screen. */
  useEffect(() => {
    const board = boardRef.current
    if (!board || !('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        board.toggleAttribute('data-inview', entry.isIntersecting)
      },
      { rootMargin: '120px 0px' },
    )

    observer.observe(board)
    return () => observer.disconnect()
  }, [])

  return (
    <section className={`sec sec--line ${styles.wrap}`} id="packages" aria-labelledby="packages-title">
      <div className="shell frame">
        <span className="x x--tl" />
        <span className="x x--tr" />

        <header className={styles.head}>
          <span className={styles.label}>{data.label}</span>
          <div className={styles.titleRow}>
            <h2 className={styles.title} id="packages-title">
              {data.title.split('\n').map((line, index) => (
                <span key={line}>
                  {index > 0 && <br />}
                  {line}
                </span>
              ))}
            </h2>
            <p className={styles.body}>{data.body}</p>
          </div>
        </header>

        <div className={styles.board} ref={boardRef}>
          <div className={styles.band} aria-hidden="true">
            <span className={styles.bandBrand}>BRAIN MEDIA — PACKAGE ARCHIVE</span>
            <span>{data.estimate}</span>
            <span className={styles.bandNote}>
              <i />
              <span dir="ltr">
                {String(data.families.length).padStart(2, '0')} FILES /{' '}
                {String(total).padStart(2, '0')} PACKAGES
              </span>
            </span>
          </div>

          <div className={styles.boardBody} data-metal={family.id}>
            <aside className={styles.dies}>
              <p className={styles.diesLabel}>
                FILES / {String(data.families.length).padStart(2, '0')}
              </p>

              <div className={styles.dieList} role="tablist" aria-label={data.familiesLabel}>
                {data.families.map((entry, index) => (
                  <button
                    key={entry.id}
                    ref={(element) => {
                      tabRefs.current[index] = element
                    }}
                    type="button"
                    role="tab"
                    id={`pkg-tab-${entry.id}`}
                    aria-selected={index === familyIndex}
                    aria-controls={`pkg-panel-${entry.id}`}
                    tabIndex={index === familyIndex ? 0 : -1}
                    className={styles.die}
                    data-metal={entry.id}
                    data-on={index === familyIndex || undefined}
                    onClick={() => chooseFamily(index)}
                    onKeyDown={(event) => onTabKeyDown(event, index)}
                  >
                    <span className={styles.dieDisc} aria-hidden="true">
                      <FamilyIcon id={entry.id} />
                    </span>
                    <span className={styles.dieCopy}>
                      <span className={styles.dieCode}>
                        {entry.n} / {entry.code}
                      </span>
                      <span className={styles.dieName}>{entry.label}</span>
                      <span className={styles.dieCount}>{entry.count}</span>
                    </span>
                  </button>
                ))}
              </div>
            </aside>

            <div className={styles.stage}>
              <span className={styles.stageDots} aria-hidden="true" />
              <span className={styles.rail} aria-hidden="true" />

              <div className={styles.hang}>
                <div className={styles.folder} data-metal={family.id}>
                  <div className={styles.folderTab} key={`tab-${family.id}`}>
                    <b>
                      {family.code} / {family.n}
                    </b>
                    <span>{family.label}</span>
                  </div>

                  <span className={styles.string} aria-hidden="true" />

                  <div className={styles.sheet} key={`sheet-${item.code}-${revision}`}>
                    <div className={styles.sheetTop}>
                      <span>{item.code}</span>
                      <span>{item.duration}</span>
                    </div>

                    <h3 className={styles.sheetName}>
                      {item.name}
                      {item.recommended ? (
                        <span className={styles.sheetStamp}>{data.recommendedLabel}</span>
                      ) : null}
                    </h3>

                    <div className={styles.sheetMeta}>
                      {family.code} / {family.n} · {String(item.includes.length).padStart(2, '0')}{' '}
                      {rtl ? 'بنود' : 'ITEMS'}
                    </div>

                    <ul className={styles.sheetList}>
                      {item.includes.slice(0, 4).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>

                    <a
                      className={styles.sheetCta}
                      href="#contact"
                      onClick={() => requestPackage(item.name)}
                    >
                      {data.cta}
                      <span aria-hidden="true">{rtl ? '←' : '→'}</span>
                    </a>

                    <div className={styles.indexTabs} aria-hidden="true">
                      {family.items.map((pkg) => (
                        <span key={pkg.code} data-on={pkg.code === item.code || undefined}>
                          {pkg.code}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.stageFoot}>
                <span className={styles.stageFamily}>
                  <i />
                  FILE {family.n} / {family.code}
                </span>
                <span className={styles.stageCount}>{family.count}</span>
              </div>
            </div>

            <div className={styles.panels}>
              {data.families.map((entry, index) => {
                const panelItem = index === familyIndex ? item : entry.items[0]

                return (
                  <div
                    key={entry.id}
                    className={styles.panel}
                    data-metal={entry.id}
                    data-active={index === familyIndex || undefined}
                    id={`pkg-panel-${entry.id}`}
                    role="tabpanel"
                    aria-labelledby={`pkg-tab-${entry.id}`}
                  >
                    <header className={styles.panelHead}>
                      <span>
                        {entry.n} / {entry.code} — {entry.label}
                      </span>
                      <span>{entry.count}</span>
                    </header>
                    <p className={styles.panelIntro}>{entry.intro}</p>

                    <ol className={styles.list}>
                      {entry.items.map((pkg) => (
                        <li
                          className={styles.item}
                          key={pkg.code}
                          data-on={pkg.code === panelItem.code || undefined}
                          data-recommended={pkg.recommended || undefined}
                        >
                          <button
                            type="button"
                            className={styles.itemButton}
                            aria-pressed={pkg.code === panelItem.code}
                            aria-controls={`pkg-spec-${entry.id}`}
                            onClick={() => {
                              if (index === familyIndex) chooseItem(pkg.code)
                            }}
                          >
                            <span className={styles.itemCode}>{pkg.code}</span>
                            <span className={styles.itemName}>
                              {pkg.name}
                              {pkg.recommended ? (
                                <span className={styles.itemStamp}>{data.recommendedLabel}</span>
                              ) : null}
                            </span>
                            <span className={styles.itemDuration}>{pkg.duration}</span>
                          </button>
                        </li>
                      ))}
                    </ol>

                    <div className={styles.specs} id={`pkg-spec-${entry.id}`} aria-live="polite">
                      {entry.items.map((pkg) => (
                        <div
                          className={styles.spec}
                          key={pkg.code}
                          data-open={pkg.code === panelItem.code || undefined}
                        >
                          <div className={styles.specTitle}>
                            <span>{pkg.code}</span>
                            <b>{pkg.name}</b>
                          </div>

                          <div className={styles.specHead}>
                            <span>{data.includesLabel}</span>
                            <span className={styles.specCount}>
                              {String(pkg.includes.length).padStart(2, '0')}
                            </span>
                            <i aria-hidden="true" />
                          </div>

                          <ul className={styles.includes}>
                            {pkg.includes.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>

                          <a
                            className={styles.cta}
                            href="#contact"
                            onClick={() => requestPackage(pkg.name)}
                          >
                            {data.cta}
                            <span className={styles.ctaArrow} aria-hidden="true">
                              {rtl ? '←' : '→'}
                            </span>
                          </a>
                          <span className={styles.quote}>{data.quote}</span>
                        </div>
                      ))}
                    </div>

                    {entry.note ? <p className={styles.note}>{entry.note}</p> : null}
                  </div>
                )
              })}
            </div>
          </div>

          <footer className={styles.foot}>
            <span className={styles.footNote}>{data.footnote}</span>
            <span className={styles.footStamp}>{data.noPrices}</span>
          </footer>
        </div>
      </div>
    </section>
  )
}
