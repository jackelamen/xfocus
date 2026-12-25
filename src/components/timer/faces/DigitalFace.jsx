import { useRef } from 'react'
import { useFaceFrame, mixHex } from './engine.js'
import { Readout, Caption, CORAL, PEACH } from './shared.jsx'

/* Digital: the time, and a tape of the whole session under it. The bars swell
   around the playhead, so "now" has a shape and glides instead of stepping. */
const N = 61
const W = 300
const H = 44
const X = i => 3 + (i * (W - 6)) / (N - 1)

export default function DigitalFace({ frame, display, stateLabel, ink, inkSoft, dark, size, fill, paused, overtime, overColor, still }) {
  const bars = useRef([])
  const head = useRef(null)
  const off = dark ? '#34374a' : '#d9dce5'

  useFaceFrame(frame, ({ p, energy, travel }) => {
    const pos = p * (N - 1)
    const breath = 1 + 0.10 * energy * Math.sin(travel * 1.6)
    for (let i = 0; i < N; i++) {
      const el = bars.current[i]
      if (!el) continue
      const d = i - pos
      const h = 9 + (i % 10 === 0 ? 5 : 0) + 20 * breath * Math.exp(-(d * d) / 7)
      el.setAttribute('y', (H - h) / 2)
      el.setAttribute('height', h)
      // Bars light progressively as the head crosses them.
      el.setAttribute('fill', mixHex(off, mixHex(PEACH, CORAL, Math.exp(d / 16)), Math.min(1, Math.max(0, 0.5 - d))))
    }
    head.current?.setAttribute('transform', `translate(${3 + p * (W - 6)} 0)`)
  }, 30)

  const w = size * (fill ? 0.98 : 0.92)
  return (
    <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <Readout display={display} size={size * (fill ? 0.4 : display.length > 5 ? 0.24 : 0.31)} color={overtime ? overColor : ink} dim={paused} still={still} />
      <svg width={w} height={(w * H) / W} viewBox={`0 0 ${W} ${H}`} style={{ marginTop: size * 0.06, overflow: 'visible' }} aria-hidden>
        {Array.from({ length: N }, (_, i) => (
          <rect key={i} ref={el => { bars.current[i] = el }} x={X(i) - 1.25} width="2.5" rx="1.25" />
        ))}
        <g ref={head}>
          <rect x="-1.5" y="-1" width="3" height={H + 2} rx="1.5" fill={dark ? '#fff' : '#1c1f33'} />
        </g>
      </svg>
      <Caption label={stateLabel} color={inkSoft} size={size} />
    </div>
  )
}
