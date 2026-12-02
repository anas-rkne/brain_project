import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'

import { findWorkProject } from '@/content/work'
import { DragRail } from '@/features/work-gallery/preview/DragRail'
import styles from '@/features/work-gallery/preview/preview.module.css'
import { isLocale } from '@/lib/i18n/config'

type PreviewPageProps = {
  params: Promise<{ lang: string }>
}

export const instant = false

export const metadata: Metadata = {
  title: 'Gallery directions — preview',
  robots: { index: false, follow: false },
}

const ROTATIONS = ['-1.4deg', '1.1deg', '1.6deg', '-0.9deg']
const SHIFTS = ['0px', '46px', '-18px', '26px']

export default async function GalleryPreviewPage({ params }: PreviewPageProps) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  const project = findWorkProject('liberica')
  if (!project) notFound()

  const ar = lang === 'ar'
  const images = project.gallery
  const imageAlt = (index: number) =>
    ar ? images[index].alt.ar : images[index].alt.en
  const service = (index: number) => project.services[index % project.services.length]

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <div className={styles.barInner}>
          <div className={styles.brand}>
            <span className={styles.brandMark}>B</span>
            <span>
              BRAIN MEDIA <b>/ PREVIEW</b>
            </span>
          </div>
          <nav className={styles.nav} aria-label={ar ? 'اتجاهات المعرض' : 'Gallery directions'}>
            <a href="#archive">
              <span>01</span>
              {ar ? 'الأرشيف' : 'Archive'}
            </a>
            <a href="#sheet">
              <span>02</span>
              {ar ? 'الشريط' : 'Contact sheet'}
            </a>
            <a href="#table">
              <span>03</span>
              {ar ? 'الطاولة' : 'The table'}
            </a>
          </nav>
        </div>
      </header>

      <div className={styles.shell}>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>GALLERY DIRECTIONS / معاينة</p>
            <h1>{ar ? 'ثلاث طرق لعرض المشروع' : 'Three ways to show a project'}</h1>
          </div>
          <p className={styles.note}>
            {ar
              ? 'نسخة تجريبية على مشروع Liberica — غير مرتبطة بالموقع. اختر الاتجاه وأثبّته على كل المشاريع.'
              : 'A working preview on the Liberica project — not linked from the site. Pick a direction to apply to every project.'}
          </p>
        </div>

        {/* 01 — ARCHIVE */}
        <section className={styles.section} id="archive">
          <div className={styles.head}>
            <span className={styles.headNo}>01</span>
            <div>
              <h2 className={styles.headTitle}>{ar ? 'الأرشيف' : 'The Archive'}</h2>
              <span className={styles.headLatin}>THE ARCHIVE</span>
            </div>
            <p className={styles.headNote}>
              {ar
                ? 'عمود صور كبير بتناوب محاذاة يمين/يسار، مع عمود معلومات ثابت ومؤشر يتتبّع الصور.'
                : 'One large image column alternating left/right, with a sticky meta rail and a frame index.'}
            </p>
          </div>

          <div className={styles.archive}>
            <aside className={styles.rail}>
              <p className={styles.railKicker}>
                CASE / {String(images.length).padStart(2, '0')} FRAMES
              </p>
              <h3 className={styles.railTitle}>{ar ? project.nameAr : project.name}</h3>
              <dl className={styles.railMeta}>
                <div>
                  <dt>{ar ? 'القطاع' : 'Sector'}</dt>
                  <dd>{project.sector}</dd>
                </div>
                <div>
                  <dt>{ar ? 'الموقع' : 'Location'}</dt>
                  <dd>{project.location}</dd>
                </div>
                <div>
                  <dt>{ar ? 'السنة' : 'Year'}</dt>
                  <dd>{project.year}</dd>
                </div>
                <div>
                  <dt>{ar ? 'الخدمات' : 'Services'}</dt>
                  <dd>{project.services.join(' · ')}</dd>
                </div>
              </dl>
              <ol className={styles.railIndex}>
                {images.map((image, index) => (
                  <li key={image.src}>
                    <a href={`#archive-${index + 1}`}>
                      {String(index + 1).padStart(2, '0')} — {service(index)}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>

            <div className={styles.stack}>
              {images.map((image, index) => (
                <figure
                  className={`${styles.archFigure} ${index % 2 === 1 ? styles.archFigureEnd : ''}`}
                  id={`archive-${index + 1}`}
                  key={image.src}
                >
                  <div className={styles.archFrame}>
                    <Image
                      src={image.src}
                      alt={imageAlt(index)}
                      width={image.width}
                      height={image.height}
                      sizes="(max-width: 900px) 100vw, 62vw"
                      loading={index === 0 ? 'eager' : 'lazy'}
                    />
                  </div>
                  <figcaption className={styles.caption}>
                    <span className={styles.captionNo}>{String(index + 1).padStart(2, '0')}</span>
                    <span>{service(index)}</span>
                    <span className={styles.captionRule} />
                    <span className={styles.captionSize}>
                      {image.width} × {image.height}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 02 — CONTACT SHEET */}
        <section className={styles.section} id="sheet">
          <div className={styles.head}>
            <span className={styles.headNo}>02</span>
            <div>
              <h2 className={styles.headTitle}>{ar ? 'الشريط' : 'Contact Sheet'}</h2>
              <span className={styles.headLatin}>CONTACT SHEET</span>
            </div>
            <p className={styles.headNote}>
              {ar
                ? 'شريط أفقي بإطارات بارتفاع واحد وعرض حسب نسبة الصورة، مع ترقيم وعلامات طباعة. اسحب بالماوس أو الإصبع.'
                : 'A horizontal rail of equal-height frames, numbered like a film contact sheet. Drag with the mouse or a finger.'}
            </p>
          </div>

          <div className={styles.sheet}>
            <div className={styles.sheetTop}>
              <span>CONTACT SHEET</span>
              <span>
                {project.name.toUpperCase()} · {String(images.length).padStart(2, '0')} FRAMES
              </span>
              <span>{project.year} / AUH</span>
            </div>
            <div className={styles.sprockets} aria-hidden />
            <DragRail className={styles.sheetRail}>
              {images.map((image, index) => (
                <figure
                  className={styles.frame}
                  key={image.src}
                  style={{ '--ar': image.width / image.height } as CSSProperties}
                >
                  <div className={styles.frameMedia}>
                    <Image
                      src={image.src}
                      alt={imageAlt(index)}
                      width={image.width}
                      height={image.height}
                      sizes="(max-width: 900px) 80vw, 45vw"
                    />
                    <span className={styles.frameNo}>{String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <figcaption className={styles.frameCaption}>
                    <span>{service(index)}</span>
                    <span>FRAME {String(index + 1).padStart(2, '0')}</span>
                  </figcaption>
                </figure>
              ))}
            </DragRail>
            <div className={styles.sheetBottom}>
              <span>DRAG / SCROLL →</span>
              <span>35MM · 400 ISO</span>
            </div>
          </div>
        </section>

        {/* 03 — THE TABLE */}
        <section className={styles.section} id="table">
          <div className={styles.head}>
            <span className={styles.headNo}>03</span>
            <div>
              <h2 className={styles.headTitle}>{ar ? 'الطاولة' : 'The Table'}</h2>
              <span className={styles.headLatin}>THE TABLE</span>
            </div>
            <p className={styles.headNote}>
              {ar
                ? 'الصور كأنها مطبوعات على طاولة الاستوديو: ميلان خفيف، ظل ورقي، وتراكب محسوب.'
                : 'Images as physical prints on the studio table: slight rotation, paper shadow, measured overlap.'}
            </p>
          </div>

          <div className={styles.table}>
            <div className={styles.tableHead}>
              <span>STUDIO TABLE / {project.name.toUpperCase()}</span>
              <span>{String(images.length).padStart(2, '0')} PRINTS — 300 GSM</span>
            </div>
            <div className={styles.prints}>
              {images.map((image, index) => (
                <figure
                  className={styles.print}
                  key={image.src}
                  style={
                    {
                      '--rot': ROTATIONS[index % ROTATIONS.length],
                      '--shift': SHIFTS[index % SHIFTS.length],
                    } as CSSProperties
                  }
                >
                  <div className={styles.paper}>
                    <Image
                      src={image.src}
                      alt={imageAlt(index)}
                      width={image.width}
                      height={image.height}
                      sizes="(max-width: 900px) 90vw, 40vw"
                    />
                  </div>
                  <figcaption className={styles.printCaption}>
                    <span>{service(index)}</span>
                    <span>PRINT {String(index + 1).padStart(2, '0')}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <div className={styles.outro}>
          <p>
            {ar
              ? 'بعد ما تختار، منشيل صفحة المعاينة ومنطبّق الاتجاه على كل المشاريع.'
              : 'Once you pick, the preview route is removed and the direction is applied to every project.'}
          </p>
          <Link href={`/${lang}/work`}>
            {ar ? 'رجوع إلى المعرض' : 'Back to the gallery'} <span aria-hidden>←</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
