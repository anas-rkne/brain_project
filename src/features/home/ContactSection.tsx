'use client'

import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'

import type { SectionsContent } from '@/content/sections'
import type { Locale } from '@/lib/i18n/config'

interface ContactSectionProps {
  data: SectionsContent['cta']
  locale: Locale
}

export function ContactSection({ data, locale }: ContactSectionProps) {
  const [name, setName] = useState('')
  const [mail, setMail] = useState('')
  const [message, setMessage] = useState('')
  const [chip, setChip] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  /* A package CTA hands the selected package to the form, so the visitor
     does not have to retype which one they clicked. */
  useEffect(() => {
    const onPackage = (event: Event) => {
      const name = (event as CustomEvent<string>).detail
      if (!name) return
      setMessage((current) =>
        current.trim() ? current : `${locale === 'ar' ? 'مهتم بباقة' : 'Interested in'}: ${name}`,
      )
    }

    window.addEventListener('bm:package', onPackage)
    return () => window.removeEventListener('bm:package', onPackage)
  }, [locale])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setStatus('sending')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mail, message, need: data.form.chips[chip] }),
      })
      setStatus(response.ok ? 'done' : 'error')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="sec cta" id="contact">
      <div className="shell frame">
        <span className="x x--tl" />
        <span className="x x--tr" />

        <div className="cta__head rv">
          <span className="label">{data.label}</span>
          <h2>
            <span className="dim">{data.titleA}</span>
            <br />
            {data.titleB}
          </h2>
          <p>{data.body}</p>
        </div>

        <div className="cta__panel rv" style={{ '--d': 100 } as CSSProperties}>
          <div className="cta__band">
            <b>{data.band.brand}</b>
            <span>{data.band.form}</span>
            <span className="cta__bandNote">
              <i aria-hidden="true" />
              {data.band.note}
            </span>
          </div>

          <form className="cta__form" onSubmit={onSubmit}>
            <div className="cta__pair">
              <div className="field">
                <label htmlFor="f-name">{data.form.name}</label>
                <input
                  id="f-name"
                  type="text"
                  autoComplete="name"
                  placeholder={data.form.namePh}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="f-mail">{data.form.mail}</label>
                <input
                  id="f-mail"
                  type="text"
                  autoComplete="email"
                  placeholder={data.form.mailPh}
                  value={mail}
                  onChange={(event) => setMail(event.target.value)}
                  required
                />
              </div>
            </div>

            <fieldset className="cta__need">
              <legend>{data.form.budget}</legend>
              <div className="chips">
                {data.form.chips.map((item, index) => (
                  <button
                    type="button"
                    className="chip"
                    key={item}
                    data-on={index === chip ? '' : undefined}
                    aria-pressed={index === chip}
                    onClick={() => setChip(index)}
                  >
                    <span className="chip__n" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {item}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor="f-msg">{data.form.msg}</label>
              <textarea
                id="f-msg"
                rows={3}
                placeholder={data.form.msgPh}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                required
              />
            </div>

            <button className="btn btn--primary cta__send" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? '…' : data.form.send}{' '}
              <span className="ar">{locale === 'ar' ? '←' : '→'}</span>
            </button>

            {status === 'done' ? (
              <p className="cta__status" role="status">
                {data.form.done}
              </p>
            ) : null}
            {status === 'error' ? (
              <p className="cta__status" role="alert" data-kind="err">
                {data.form.error}
              </p>
            ) : null}
          </form>

          <aside className="cta__side">
            <p className="cta__sideHead">{data.sideLabel}</p>
            {data.aside.map((row) => (
              <div className="row" key={row.small}>
                <small>{row.small}</small>
                {row.text.includes('@') ? (
                  <a href={`mailto:${row.text}`}>{row.text}</a>
                ) : (
                  <b>{row.text}</b>
                )}
                {'sub' in row && row.sub ? <p>{row.sub}</p> : null}
              </div>
            ))}
          </aside>
        </div>
      </div>
    </section>
  )
}
