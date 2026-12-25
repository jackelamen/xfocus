import { useId, useRef } from 'react'
import { useFaceFrame, polar } from './engine.js'
import { Readout, Caption, CORAL, CORAL_DEEP } from './shared.jsx'

/* Analog: a true minute dial. The disc covers the minutes that are really
   left, read against printed numerals, and the second hand sweeps. Sessions
   over an hour switch to a two or four hour dial. */
const R = 78

const sector = (r, deg) => {
  if (deg >= 359.9) return `M100 ${100 - r}a${r} ${r} 0 1 1 -0.01 0z`
  if (deg <= 0.05) return ''
  const [x, y] = polar(100, 100, r, deg)
  return `M100 100L100 ${100 - r}A${r} ${r} 0 ${deg > 180 ? 1 : 0} 1 ${x} ${y}z`
}

export default function AnalogFace({ frame, display, stateLabel, ink, inkSoft, dark, size, paused, overtime, overColor, still }) {
  const id = useId().replace(/:/g, '')
  const disc = useRef(null)
  const hand = useRef(null)
  const second = useRef(null)
  const mins = frame.flow ? 60 : frame.plannedSecs / 60
  const scale = mins <= 60 ? 60 : mins <= 120 ? 120 : 240

  useFaceFrame(frame, ({ dial, elapsed }) => {
    const deg = ((dial / 60) % scale) / scale * 360
    const full = dial > 0 && dial / 60 >= scale ? 360 : deg
    disc.current.setAttribute('d', sector(R - 15, full))
    hand.current.setAttribute('transform', `rotate(${deg} 100 100)`)
    second.current.setAttribute('transform', `rotate(${(elapsed % 60) * 6} 100 100)`)
  })

  const mark = dark ? '#e9eaf0' : '#1c1f33'
  const box = size * 0.78
  return (
    <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <svg width={box} height={box} viewBox="0 0 200 200" style={{ overflow: 'visible' }} aria-hidden>
        <defs>
          <linearGradient id={`${id}rim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={dark ? '#5a5e75' : '#ffffff'} />
            <stop offset="1" stopColor={dark ? '#1b1d29' : '#c3c7d4'} />
          </linearGradient>
          <radialGradient id={`${id}dial`} cx="0.5" cy="0.35" r="0.75">
            <stop offset="0" stopColor={dark ? '#2a2d3d' : '#ffffff'} />
            <stop offset="1" stopColor={dark ? '#1a1c28' : '#f3f4f8'} />
          </radialGradient>
          <linearGradient id={`${id}disc`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor={overtime ? CORAL : '#ff7c54'} />
            <stop offset="1" stopColor={overtime ? CORAL_DEEP : '#f9582a'} />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="196" rx="70" ry="6" fill="#000" opacity={dark ? 0.35 : 0.07} />
        <circle cx="100" cy="100" r="98" fill={`url(#${id}rim)`} />
        <circle cx="100" cy="100" r="98" fill="none" stroke={dark ? '#0c0d14' : '#b4b9c8'} strokeWidth="0.75" />
        <circle cx="100" cy="100" r="92" fill={`url(#${id}dial)`} />
        <circle cx="100" cy="100" r="92" fill="none" stroke="#000" strokeOpacity={dark ? 0.4 : 0.08} strokeWidth="1.5" />

        <path ref={disc} fill={`url(#${id}disc)`} opacity={paused ? 0.55 : 1} style={{ transition: 'opacity 0.5s ease' }} />

        {Array.from({ length: 60 }, (_, i) => {
          const major = i % 5 === 0
          const [x1, y1] = polar(100, 100, major ? R - 12 : R - 10, i * 6)
          const [x2, y2] = polar(100, 100, R - 5, i * 6)
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={mark} strokeWidth={major ? 1.9 : 0.8} opacity={major ? 0.9 : 0.4} strokeLinecap="round" />
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const [x, y] = polar(100, 100, R + 4.5, i * 30)
          return (
            <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fill={mark} opacity={i % 3 === 0 ? 1 : 0.6}
              style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: scale > 60 ? 8.5 : 10 }}>
              {i === 0 ? 0 : (i * scale) / 12}
            </text>
          )
        })}

        <g ref={hand}>
          <path d="M98.4 104L98.8 38Q100 35.5 101.2 38L101.6 104z" fill="#000" opacity="0.14" transform="translate(1.2 1.6)" />
          <path d="M98.4 104L98.8 38Q100 35.5 101.2 38L101.6 104z" fill={dark ? '#fff' : '#1c1f33'} />
        </g>
        <g ref={second}>
          <line x1="100" y1="116" x2="100" y2="29" stroke={dark ? '#ffb18f' : '#8f2a08'} strokeWidth="1" strokeLinecap="round" />
          <circle cx="100" cy="112" r="2.6" fill={dark ? '#ffb18f' : '#8f2a08'} />
        </g>
        <circle cx="100" cy="100" r="6.5" fill={dark ? '#fff' : '#1c1f33'} />
        <circle cx="100" cy="100" r="2.2" fill={CORAL} />
      </svg>
      <div className="flex flex-col items-center" style={{ marginTop: size * 0.035 }}>
        <Readout display={display} size={size * 0.12} color={overtime ? overColor : ink} dim={paused} still={still} />
        <Caption label={stateLabel} color={inkSoft} size={size} />
      </div>
    </div>
  )
}
