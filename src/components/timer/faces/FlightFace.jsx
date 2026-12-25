import { useId, useRef } from 'react'
import { useFaceFrame, seeded, smooth } from './engine.js'
import Scene, { VW, VH } from './Scene.jsx'
import { CORAL } from './shared.jsx'

/* Flight: cruising above the cloud deck. The aircraft climbs out, levels off
   and noses down for arrival; the route line at the top is the session. */
const TILE = 480
function bank(seed, n, y, rMin, rMax) {
  const rnd = seeded(seed)
  const out = []
  for (let i = 0; i < n; i++) {
    const x = (i / n) * TILE + rnd() * 14
    const swell = 0.5 + 0.5 * Math.sin((x / TILE) * Math.PI * 4 + seed)
    const r = rMin + (rMax - rMin) * (0.35 * rnd() + 0.65 * swell)
    out.push([x, y + rnd() * 5, r])
  }
  return out
}
const FAR = bank(11, 34, 166, 7, 17)
const MID = bank(29, 30, 188, 11, 26)
const NEAR = bank(47, 22, 224, 16, 34)

const loop = (el, travel, speed) => el?.setAttribute('transform', `translate(${-((travel * speed) % TILE)} 0)`)
const ROUTE = 'M36 40Q160 6 284 40'

export default function FlightFace({ frame, ...ui }) {
  const id = useId().replace(/:/g, '')
  const far = useRef(null), mid = useRef(null), near = useRef(null)
  const jet = useRef(null), beacon = useRef(null), trail = useRef(null)
  const route = useRef(null), dot = useRef(null), seen = useRef(-1)

  useFaceFrame(frame, ({ p, energy, travel }) => {
    loop(far.current, travel, 5)
    loop(mid.current, travel, 14)
    loop(near.current, travel, 38)
    const pitch = -7 * (1 - smooth(0.02, 0.16, p)) + 4 * smooth(0.86, 0.98, p)
    const alt = 16 * (1 - smooth(0, 0.16, p)) + 12 * smooth(0.86, 1, p)
    const bob = energy * 1.6 * Math.sin(travel * 0.7)
    jet.current.setAttribute('transform', `translate(168 ${106 + alt + bob}) rotate(${pitch + energy * 0.5 * Math.sin(travel * 0.7 + 1)})`)
    trail.current.setAttribute('opacity', 0.75 * energy)
    // Anti-collision light: one soft flash every two seconds.
    beacon.current.setAttribute('opacity', energy * Math.pow(Math.max(0, Math.sin(travel * Math.PI)), 14))
    // Measuring the path is the costly part; skip it until the dot moves.
    if (Math.abs(p - seen.current) > 1e-4 || (p === 1 && seen.current !== 1)) {
      seen.current = p
      route.current.setAttribute('stroke-dashoffset', 1 - p)
      const pt = route.current.getPointAtLength(route.current.getTotalLength() * p)
      dot.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`)
    }
  })

  return (
    <Scene id={id} {...ui}>
      <defs>
        {[['far', '#ffd9b8', '#e98e6b', 148, 186], ['mid', '#ffc6a0', '#8d4c50', 160, 214], ['near', '#e8967a', '#2f2a42', 188, 236]].map(([k, a, b, y1, y2]) => (
          <linearGradient key={k} id={`${id}${k}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y1} y2={y2}>
            <stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <linearGradient id={`${id}hull`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#eceef6" /><stop offset="0.75" stopColor="#a8a9c0" /><stop offset="1" stopColor="#f0a98a" />
        </linearGradient>
        <linearGradient id={`${id}wing`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f93ad" /><stop offset="1" stopColor="#e4e7f1" />
        </linearGradient>
        <linearGradient id={`${id}fin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff9068" /><stop offset="1" stopColor="#d9400f" />
        </linearGradient>
        <linearGradient id={`${id}trail`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff1e6" stopOpacity="0" /><stop offset="0.12" stopColor="#fff1e6" stopOpacity="0.7" /><stop offset="1" stopColor="#fff1e6" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width={VW} height={VH} fill={`url(#${id}sky)`} transform="translate(0 -40)" />
      <circle cx="70" cy="148" r="104" fill={`url(#${id}glow)`} />
      <circle cx="70" cy="148" r="15" fill="#fff0dc" />

      {[[far, FAR, 'far'], [mid, MID, 'mid']].map(([ref, set, k]) => <Bank key={k} innerRef={ref} set={set} fill={`url(#${id}${k})`} />)}

      <g ref={jet}>
        <g ref={trail} opacity="0">
          <rect x="-250" y="13.2" width="248" height="2.6" rx="1.3" fill={`url(#${id}trail)`} />
          <rect x="-262" y="6.4" width="248" height="1.6" rx="0.8" fill={`url(#${id}trail)`} opacity="0.6" />
        </g>
        <Airliner id={id} beacon={beacon} />
      </g>

      <Bank innerRef={near} set={NEAR} fill={`url(#${id}near)`} />

      <g fill="none" strokeLinecap="round">
        <path d={ROUTE} stroke="#fff" strokeOpacity="0.3" strokeWidth="1.6" strokeDasharray="0.1 5" />
        <path ref={route} d={ROUTE} stroke={CORAL} strokeWidth="2.6" pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />
      </g>
      <circle cx="36" cy="40" r="3" fill={CORAL} />
      <circle cx="284" cy="40" r="3" fill="#141830" stroke="#fff" strokeWidth="1.6" />
      <g ref={dot}><circle r="5.6" fill="#fff" opacity="0.22" /><circle r="3.2" fill="#fff" /></g>
    </Scene>
  )
}

function Bank({ innerRef, set, fill }) {
  return (
    <g ref={innerRef} fill={fill}>
      {[0, TILE].map(o => set.map(([x, y, r], i) => <circle key={`${o}${i}`} cx={x + o} cy={y} r={r} />))}
      <rect x="-40" y={set[0][1]} width={TILE * 2 + 80} height="80" />
    </g>
  )
}

/* Twin-engine airliner in profile, nose to the right, about 178 units long. */
function Airliner({ id, beacon }) {
  return (
    <g>
      {/* far wing and far tailplane */}
      <path d="M22 -1L2 -12.5H-4L4 -1z" fill="#77799a" />
      <path d="M-68 -6L-82 -12H-87L-80 -5z" fill="#77799a" />
      {/* fin with dorsal fillet */}
      <path d="M-44 -9.4C-52 -11 -58 -13.4 -62 -18L-76 -38.4C-77 -39.8 -78.4 -40.4 -80 -40.4H-87.4L-80.4 -8z" fill={`url(#${id}fin)`} />
      <path d="M-80.6 -34H-73M-79.4 -28H-69" stroke="#fff" strokeWidth="1.6" opacity="0.85" />
      {/* hull */}
      <path
        d="M89 0.8C88.4 -2.6 82 -6.2 76 -8C72 -9.4 68 -9.8 62 -9.8H-52C-64 -9.8 -78 -9 -91 -7.4C-92.6 -7 -92.6 -5.4 -91 -5C-78 -0.6 -62 7.4 -48 8.6C-46 8.8 -44 8.9 -40 8.9H60C76 8.9 89.6 5.6 89 0.8z"
        fill={`url(#${id}hull)`}
      />
      <path d="M-91 -5C-78 -0.6 -62 7.4 -48 8.6L-40 8.9H60C70 8.9 78 7.6 83 5.6C60 7 -30 6 -91 -5z" fill={CORAL} opacity="0.85" />
      {/* windows, doors, cockpit */}
      <g fill="#ffdca8">
        {Array.from({ length: 27 }, (_, i) => i !== 13 && <rect key={i} x={-46 + i * 3.7} y="-4.4" width="1.7" height="2.5" rx="0.8" />)}
      </g>
      <g fill="none" stroke="#9a9db5" strokeWidth="0.45"><rect x="57" y="-6" width="3.8" height="8.6" rx="1" /><rect x="-54" y="-6" width="3.6" height="8" rx="1" /><path d="M66 -9.6V8.6" opacity="0.5" /></g>
      <path d="M72.6 -7.4L78.4 -5.4C80 -4.8 81.2 -4 82 -3.2L73.6 -3.6C72.4 -4.4 72 -6.4 72.6 -7.4z" fill="#1c2036" />
      <path d="M75.8 -6.2L75.6 -3.6M78.8 -5.2L78.8 -3.4" stroke="#eceef6" strokeWidth="0.5" />
      <path d="M-50 -9C-20 -9.4 40 -9.6 66 -8.8" fill="none" stroke="#fff" strokeWidth="0.8" />
      {/* near tailplane */}
      <path d="M-66 -4.4L-86 0.8C-88 1.2 -90 1 -91 0.6L-82 -5.2z" fill={`url(#${id}wing)`} />
      {/* engine under the near wing */}
      <path d="M4 10.4C4 7.4 8 6.2 14 6.2H23C26 6.2 27.4 8 27.4 11C27.4 14 26 16 23 16H14C8 16 4 13.6 4 10.4z" fill="#e4e7f1" />
      <path d="M4 10.4C4 13.6 8 16 14 16H23C25 16 26.4 15 27 13.2C20 14 10 13.2 4 10.4z" fill="#8a8ca8" />
      <path d="M24.6 6.4C26.6 7 27.4 8.6 27.4 11C27.4 13.6 26.4 15.4 24.6 15.9C23.4 13 23.4 9.2 24.6 6.4z" fill="#1c2036" />
      <path d="M4 8.8L-1 10.4L4 12.2z" fill="#5a5d78" />
      {/* near wing sweeps toward the viewer */}
      <path d="M26 3.4C18 2.4 2 2.6 -6 4L-37 24.4L-41 24.8L-40.4 27H-34.4L-4 15C8 10.6 20 6.8 26 3.4z" fill={`url(#${id}wing)`} />
      <path d="M26 3.4C10 8 -14 18 -34.4 27" fill="none" stroke="#fff" strokeWidth="0.7" opacity="0.8" />
      <path d="M-37 24.4L-44.6 16.6H-41.6L-33.8 24.2z" fill={CORAL} />
      <g ref={beacon} opacity="0"><path d="M-15 -9.8A9 7 0 0 1 3 -9.8z" fill="#ff5a3a" opacity="0.4" /><path d="M-7.6 -9.8A1.6 1.6 0 0 1 -4.4 -9.8z" fill="#fff0ea" /></g>
    </g>
  )
}
