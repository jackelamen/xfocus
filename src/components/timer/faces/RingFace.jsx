import { useRef } from 'react'
import { useFaceFrame, polar, mixHex } from './engine.js'
import { Readout, Caption, CORAL, CORAL_DEEP } from './shared.jsx'

/* Ring: the arc brightens from its tail to its head, and a light sweeps the
   minute marks once every sixty seconds. Overtime laps the ring a second time
   in a deeper tone, so going over is visible at a glance. */
const R = 88          // arc radius in a 200 box
const T = 13          // arc thickness

export default function RingFace({ frame, display, stateLabel, ink, inkSoft, dark, size, paused, overtime, overColor, still }) {
  const arc = useRef(null)
  const head = useRef(null)
  const cap = useRef(null)
  const ticks = useRef([])
  const tail = dark ? '#5a3429' : '#ffd8c8'
  const tickOff = dark ? '#3a3d50' : '#d3d6e0'
  const tickOn = dark ? '#ffffff' : '#1c1f33'

  useFaceFrame(frame, ({ p, over, elapsed, energy }) => {
    const lap = over > 0 ? over % 1 : p
    const from = over > 0 ? CORAL : tail
    const to = over > 0 ? CORAL_DEEP : CORAL
    const rest = over > 0 ? CORAL : 'transparent'
    const deg = lap * 360
    arc.current.style.background = lap < 0.0005 ? rest :
      `conic-gradient(${from} 0deg, ${to} ${deg}deg, ${rest} ${deg + 0.4}deg 360deg)`
    const [x, y] = polar(100, 100, R, deg)
    const shown = lap > 0.001 ? 1 : 0
    head.current.setAttribute('transform', `translate(${x} ${y}) rotate(${deg})`)
    head.current.setAttribute('opacity', shown)
    head.current.firstChild.nextSibling.setAttribute('fill', to)
    cap.current.setAttribute('fill', from)
    cap.current.setAttribute('opacity', shown)

    const sweep = elapsed % 60
    for (let i = 0; i < 60; i++) {
      // distance behind the sweep: a short comet tail, longest at the head
      const behind = (sweep - i + 60) % 60
      const ahead = (i - sweep + 60) % 60
      const glow = energy * Math.max(Math.exp(-behind / 3.2), Math.exp(-ahead / 0.45))
      const el = ticks.current[i]
      el.setAttribute('stroke', mixHex(tickOff, tickOn, glow))
      el.setAttribute('stroke-width', 1.5 + glow * 0.9)
    }
  }, 30)

  return (
    <div className="relative" style={{ width: size, height: size, opacity: paused ? 0.75 : 1, transition: 'opacity 0.5s ease' }}>
      <svg className="absolute inset-0" width={size} height={size} viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r={R} fill="none" stroke={dark ? '#20222f' : '#eceef3'} strokeWidth={T} />
        {Array.from({ length: 60 }, (_, i) => {
          const [x1, y1] = polar(100, 100, i % 5 === 0 ? 69 : 71.5, i * 6)
          const [x2, y2] = polar(100, 100, 75, i * 6)
          return <line key={i} ref={el => { ticks.current[i] = el }} x1={x1} y1={y1} x2={x2} y2={y2} strokeLinecap="round" />
        })}
      </svg>
      <div
        ref={arc}
        className="absolute rounded-full"
        style={{
          inset: size * (100 - R - T / 2) / 200,
          mask: `radial-gradient(farthest-side, transparent calc(100% - ${(T / 200) * size}px), #000 calc(100% - ${(T / 200) * size - 0.75}px))`,
          WebkitMask: `radial-gradient(farthest-side, transparent calc(100% - ${(T / 200) * size}px), #000 calc(100% - ${(T / 200) * size - 0.75}px))`,
        }}
      />
      <svg className="absolute inset-0" width={size} height={size} viewBox="0 0 200 200" style={{ overflow: 'visible' }} aria-hidden>
        <path ref={cap} d={`M100 ${100 - R - T / 2}a${T / 2} ${T / 2} 0 0 0 0 ${T}z`} />
        <g ref={head}>
          {/* soft shadow ahead of the head keeps it legible over its own tail */}
          <circle cx="2.2" cy="0" r={T / 2 + 0.6} fill="#000" opacity="0.13" />
          <circle r={T / 2} />
          <circle r={T * 0.2} fill="#fff" />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Readout display={display} size={size * (display.length > 5 ? 0.165 : 0.205)} color={overtime ? overColor : ink} still={still} />
        <Caption label={stateLabel} color={inkSoft} size={size} />
      </div>
    </div>
  )
}
