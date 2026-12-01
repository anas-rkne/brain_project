'use client'

import { useEffect, useRef, useState } from 'react'

import styles from './work-gallery.module.css'

interface AudioToggleProps {
  labels: { on: string; off: string }
}

export function AudioToggle({ labels }: AudioToggleProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.volume = 0.32
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onPause)

    return () => {
      audio.pause()
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onPause)
    }
  }, [])

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      try {
        await audio.play()
      } catch {
        setPlaying(false)
      }
    } else {
      audio.pause()
    }
  }

  return (
    <>
      <audio ref={audioRef} src="/audio/ambient-technology.mp3" loop preload="none" />
      <button
        type="button"
        className={styles.audio}
        data-on={playing}
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? labels.off : labels.on}
        title={playing ? labels.off : labels.on}
      >
        <span className={styles.audioBars} aria-hidden data-on={playing}>
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className={styles.audioLabel}>{playing ? labels.off : labels.on}</span>
      </button>
    </>
  )
}
