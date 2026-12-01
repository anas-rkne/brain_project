interface MarqueeProps {
  words: string[]
}

/**
 * The stock strip: a static ledger of what the studio makes.
 * No loop, no mask — a ruled row that scrolls sideways when it
 * outgrows the viewport. Indices are printed, not animated.
 */
export function Marquee({ words }: MarqueeProps) {
  return (
    <div className="stock" aria-hidden="true">
      <ol className="stock__row">
        {words.map((word, index) => (
          <li className="stock__item" key={word}>
            <span className="stock__idx">{String(index + 1).padStart(2, '0')}</span>
            <span className="stock__word">{word}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
