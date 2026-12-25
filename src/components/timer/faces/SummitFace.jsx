import { useId, useRef } from 'react'
import { useFaceFrame, ridge, toPath, smooth, lerp, seeded } from './engine.js'
import Scene, { VW, VH } from './Scene.jsx'
import { CORAL } from './shared.jsx'

/* Summit: a dawn climb along the skyline. The sun rises exactly as fast as
   the session passes, and the finished part of the ridge stays lit. */
const FAR = ridge([[-10, 128], [40, 104], [86, 120], [140, 92], [196, 116], [250, 98], [330, 122]], 5, 18)
const MID = ridge([[-10, 150], [50, 136], [104, 118], [150, 142], [214, 122], [270, 140], [330, 130]], 21, 20)
const LOW = ridge([[-10, 176], [70, 158], [130, 166], [200, 150], [330, 168]], 9, 14)
const CLIMB = ridge([[-14, 208], [40, 190], [92, 176], [134, 146], [168, 134], [204, 98], [236, 66]], 33, 7, 4)
const DESCENT = ridge([[236, 66], [262, 92], [292, 112], [334, 150]], 14, 12, 4)
const START = CLIMB.findIndex(([x]) => x > 22)
// Stops a step short of the top, so the hiker stands beside the flag.
const TRAIL = CLIMB.slice(START).filter(([x]) => x < 225)

// Trail by arc length, so pace over the ground is even.
const LEN = TRAIL.reduce((acc, [x, y], i) => {
  acc.push(i ? acc[i - 1] + Math.hypot(x - TRAIL[i - 1][0], y - TRAIL[i - 1][1]) : 0)
  return acc
}, [])
const TOTAL = LEN[LEN.length - 1]
function along(p) {
  const d = Math.min(TOTAL, Math.max(0, p * TOTAL))
  let i = 1
  while (i < LEN.length - 1 && LEN[i] < d) i++
  const t = (d - LEN[i - 1]) / (LEN[i] - LEN[i - 1] || 1)
  return [lerp(TRAIL[i - 1][0], TRAIL[i][0], t), lerp(TRAIL[i - 1][1], TRAIL[i][1], t)]
}
const rnd = seeded(41)
const STARS = Array.from({ length: 34 }, () => [rnd() * VW, rnd() * 84, 0.4 + rnd() * 0.7])

// Two-bone leg: where the knee goes for a given foot.
function leg(hx, hy, fx, fy, a, b) {
  const dx = fx - hx, dy = fy - hy
  const d = Math.min(a + b - 0.01, Math.hypot(dx, dy))
  const k = Math.acos((a * a + d * d - b * b) / (2 * a * d))
  const ang = Math.atan2(dy, dx) - k
  return `M${hx} ${hy}L${hx + a * Math.cos(ang)} ${hy + a * Math.sin(ang)}L${fx} ${fy}`
}
const step = phase => {
  const t = ((phase % 1) + 1) % 1
  return t < 0.6
    ? [lerp(3.6, -3.8, t / 0.6), 0]
    : [lerp(-3.8, 3.6, smooth(0.6, 1, t)), -2.6 * Math.sin(((t - 0.6) / 0.4) * Math.PI)]
}

export default function SummitFace({ frame, ...ui }) {
  const id = useId().replace(/:/g, '')
  const dawn = useRef(null), stars = useRef(null), sun = useRef(null), mist = useRef(null), mist2 = useRef(null)
  const lit = useRef(null), man = useRef(null), body = useRef(null)
  const legA = useRef(null), legB = useRef(null), arm = useRef(null), pole = useRef(null), flag = useRef(null)

  useFaceFrame(frame, ({ p, energy, travel }) => {
    dawn.current.setAttribute('opacity', smooth(0, 0.9, p))
    stars.current.setAttribute('opacity', 0.9 * (1 - smooth(0.1, 0.6, p)))
    sun.current.setAttribute('transform', `translate(112 ${lerp(150, 62, p)})`)
    mist.current.setAttribute('transform', `translate(${14 * Math.sin(travel * 0.09)} 0)`)
    mist2.current.setAttribute('transform', `translate(${-18 * Math.sin(travel * 0.07 + 1)} 0)`)
    lit.current.setAttribute('stroke-dashoffset', 1 - p)

    const [x, y] = along(p)
    man.current.setAttribute('transform', `translate(${x} ${y}) scale(1.28)`)
    // Standing still when paused or at the top; the stride fades in and out.
    const walk = energy * (p >= 1 ? 0 : 1)
    const ph = travel * 0.62
    const [ax, ay] = step(ph), [bx, by] = step(ph + 0.5)
    const hipY = -10.2 - walk * 0.35 * Math.cos(ph * Math.PI * 4)
    const rise = 0.3   // uphill foot lands higher
    legA.current.setAttribute('d', leg(0, hipY, lerp(1.3, ax, walk), walk * (ay - ax * rise), 5.5, 5.6))
    legB.current.setAttribute('d', leg(0, hipY, lerp(-1.6, bx, walk), walk * (by - bx * rise), 5.5, 5.6))
    body.current.setAttribute('transform', `translate(0 ${hipY + 10.2}) rotate(${lerp(3, 9, walk)} 0 -10)`)
    const reach = 5.6 + walk * 1.7 * Math.sin(ph * Math.PI * 2)
    arm.current.setAttribute('d', `M2.2 ${hipY - 7}L4 ${hipY - 3.6}L${reach + 1.2} ${hipY - 4.6}`)
    pole.current.setAttribute('d', `M${reach + 1.4} ${hipY - 5.6}L${reach + 2.6 - walk * 1.2 * Math.sin(ph * Math.PI * 2)} ${-1.4 - walk * Math.max(0, Math.cos(ph * Math.PI * 2))}`)

    const w = i => Math.sin(travel * 2.6 - i) * (0.5 + 1.2 * energy)
    flag.current.setAttribute('d', `M0 -24C5 ${-24 + w(0)} 9 ${-24 + w(1)} 17 ${-22 + w(2)}L17 ${-13.5 + w(2)}C9 ${-14 + w(1)} 5 ${-13 + w(0)} 0 -13z`)
  })

  return (
    <Scene id={id} {...ui}>
      <defs>
        <linearGradient id={`${id}dawn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#56597e" /><stop offset="0.35" stopColor="#d98a78" /><stop offset="0.62" stopColor="#ffc199" /><stop offset="1" stopColor="#ffe4c4" />
        </linearGradient>
        {[['far', '#c9776a', '#e79a7c'], ['mid', '#7d4c5c', '#b86a62'], ['low', '#4a3650', '#7b4a58'], ['near', '#232338', '#12131f']].map(([k, a, b]) => (
          <linearGradient key={k} id={`${id}${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        ))}
        <linearGradient id={`${id}mist`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd9bd" stopOpacity="0" /><stop offset="0.5" stopColor="#ffd9bd" stopOpacity="0.38" /><stop offset="1" stopColor="#ffd9bd" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width={VW} height={VH} fill={`url(#${id}sky)`} transform="translate(0 -52)" />
      <rect ref={dawn} width={VW} height={VH * 0.8} fill={`url(#${id}dawn)`} opacity="0" />
      <g ref={stars} fill="#fff">{STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
      <g ref={sun}><circle r="96" fill={`url(#${id}glow)`} /><circle r="14" fill="#fff3e0" /></g>

      <path d={`${toPath(FAR)}V226H-10z`} fill={`url(#${id}far)`} />
      <rect ref={mist} x="-40" y="104" width="400" height="44" fill={`url(#${id}mist)`} />
      <path d={`${toPath(MID)}V226H-10z`} fill={`url(#${id}mid)`} />
      <rect ref={mist2} x="-40" y="132" width="400" height="44" fill={`url(#${id}mist)`} />
      <path d={`${toPath(LOW)}V226H-10z`} fill={`url(#${id}low)`} />

      <path d={`${toPath([...CLIMB, ...DESCENT.slice(1)])}V240H-14z`} fill={`url(#${id}near)`} />
      {/* snow on the lee of the summit */}
      <path d="M236 66L246 76L243 82L250 88L245 96L238 88L234 97L228 88L221 92L226 82L219 82z" fill="#e9dcd9" opacity="0.92" />
      <path d="M236 66L246 76L243 82L250 88L245 96L238 88L237 78z" fill="#9b8a9c" opacity="0.7" />

      <g transform="translate(237 67)">
        <path d="M0 1V-25" stroke="#f4f2ee" strokeWidth="1.5" strokeLinecap="round" />
        <path ref={flag} fill={CORAL} />
      </g>

      <path d={toPath(TRAIL)} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.3" strokeDasharray="0.1 4" strokeLinecap="round" />
      <path ref={lit} d={toPath(TRAIL)} fill="none" stroke={CORAL} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />

      <g ref={man} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path ref={legB} stroke="#0c0d17" strokeWidth="2.1" />
        <path ref={legA} stroke="#1a1b2a" strokeWidth="2.3" />
        <g ref={body}>
          {/* pack */}
          <path d="M-1.6 -19.6C-4.6 -19.8 -5.8 -18.6 -5.8 -16.6V-12C-5.8 -10.4 -4.6 -10 -3 -10H-0.6z" fill={CORAL} stroke="none" />
          <path d="M-5.2 -20.6H-1.4" stroke="#ffd9c6" strokeWidth="1.7" />
          <path d="M-5.6 -14.4H-1.4" stroke="#b7350c" strokeWidth="0.8" />
          {/* jacket */}
          <path d="M-1.8 -19C-0.4 -20.4 2 -20.2 2.6 -18.4C3.2 -15.6 2.8 -12.6 2.2 -9.8H-2C-2.4 -13 -2.6 -16.4 -1.8 -19z" fill="#1a1b2a" stroke="none" />
          {/* head, with a beanie */}
          <circle cx="1.5" cy="-22.9" r="2.5" fill="#7a4238" stroke="none" />
          <path d="M-1.3 -22.6C-1.7 -26.8 4 -27.2 4.3 -23.5z" fill="#f4f2ee" stroke="none" />
          <path d="M-1.2 -22.9L4.2 -23.8" stroke={CORAL} strokeWidth="1.1" />
        </g>
        <path ref={arm} stroke="#2b2d42" strokeWidth="1.7" />
        <path ref={pole} stroke="#e8e6ee" strokeWidth="0.7" />
      </g>
    </Scene>
  )
}
