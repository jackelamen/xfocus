import { useState } from 'react'

export const CORAL = '#ff6a3d'
export const CORAL_DEEP = '#d9400f'
export const PEACH = '#ffb18f'

/* One character that rolls to its next value. Only the digit that changed
   moves, so the readout stays calm. */
function Digit({ char, still }) {
  const [st, setSt] = useState({ cur: char, prev: null, n: 0 })
  if (st.cur !== char) setSt({ cur: char, prev: st.cur, n: st.n + 1 })
  if (still) return <span>{char}</span>
  return (
    <span className="relative inline-block">
      {st.prev !== null && (
        <span key={`o${st.n}`} aria-hidden className="xf-digit-out absolute inset-0 text-center">{st.prev}</span>
      )}
      <span key={`i${st.n}`} className={`inline-block ${st.prev !== null ? 'xf-digit-in' : ''}`}>{st.cur}</span>
    </span>
  )
}

export function Readout({ display, size, color, dim, still }) {
  // Keyed from the right so 100:00 -> 99:59 keeps seconds in place.
  const chars = display.split('')
  return (
    <span
      className="inline-flex tabular-nums whitespace-nowrap"
      style={{
        fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: size, lineHeight: 1,
        letterSpacing: '-0.02em', color, opacity: dim ? 0.5 : 1, transition: 'opacity 0.5s ease, color 0.5s ease',
      }}
    >
      {chars.map((c, i) => {
        const key = chars.length - i
        return /\d/.test(c)
          ? <Digit key={key} char={c} still={still} />
          : <span key={key} style={{ position: 'relative', top: c === ':' ? '-0.06em' : 0 }}>{c}</span>
      })}
    </span>
  )
}

export function Caption({ label, color, size }) {
  if (!label) return null
  return (
    <span
      className="font-semibold"
      style={{ fontSize: Math.max(11, Math.min(15, size * 0.048)), color, marginTop: size * 0.022, lineHeight: 1.2 }}
    >
      {label.charAt(0).toUpperCase() + label.slice(1)}
    </span>
  )
}
