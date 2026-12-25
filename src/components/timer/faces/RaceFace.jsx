import { useId, useRef } from 'react'
import { useFaceFrame } from './engine.js'
import Scene, { VW, VH } from './Scene.jsx'
import { CORAL } from './shared.jsx'

/* F1: trackside at dusk. The car holds the frame while the circuit streams
   past; one lap of the map above it is the whole session. */
const LAP = 'M30 52C22 44 24 31 35 29L73 24C82 23 84 32 78 36C72 40 75 46 82 44L106 35C116 32 124 40 119 49C115 56 106 55 100 59C92 64 84 62 76 61L44 60C38 60 34 56 30 52Z'

const loop = (el, travel, speed, tile) => el?.setAttribute('transform', `translate(${-((travel * speed) % tile)} 0)`)

export default function RaceFace({ frame, ...ui }) {
  const id = useId().replace(/:/g, '')
  const stands = useRef(null), wall = useRef(null), kerb = useRef(null), dash = useRef(null)
  const car = useRef(null), rear = useRef(null), front = useRef(null), air = useRef(null)
  const lap = useRef(null), dot = useRef(null), seen = useRef(-1)

  useFaceFrame(frame, ({ p, energy, travel }) => {
    loop(stands.current, travel, 16, 320)
    loop(wall.current, travel, 74, 160)
    loop(kerb.current, travel, 150, 36)
    loop(dash.current, travel, 190, 96)
    // Suspension: two slow sines, never a jitter.
    const y = energy * (0.55 * Math.sin(travel * 5.1) + 0.3 * Math.sin(travel * 8.7))
    car.current.setAttribute('transform', `translate(0 ${y})`)
    const spin = (travel * 620) % 360
    rear.current.setAttribute('transform', `rotate(${spin})`)
    front.current.setAttribute('transform', `rotate(${spin})`)
    air.current.setAttribute('opacity', energy)
    air.current.setAttribute('stroke-dashoffset', -travel * 150)
    // Measuring the path is the costly part; skip it until the dot moves.
    if (Math.abs(p - seen.current) > 1e-4 || (p === 1 && seen.current !== 1)) {
      seen.current = p
      lap.current.setAttribute('stroke-dashoffset', 1 - p)
      const len = lap.current.getTotalLength()
      const pt = lap.current.getPointAtLength(len * p)
      dot.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`)
    }
  })

  return (
    <Scene id={id} {...ui}>
      <defs>
        <linearGradient id={`${id}road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3c46" /><stop offset="0.35" stopColor="#2a2838" /><stop offset="1" stopColor="#171928" />
        </linearGradient>
        <linearGradient id={`${id}body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffa27c" /><stop offset="0.35" stopColor="#ff6a3d" /><stop offset="1" stopColor="#b7350c" />
        </linearGradient>
        <linearGradient id={`${id}carbon`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b4f66" /><stop offset="1" stopColor="#141623" />
        </linearGradient>
        <radialGradient id={`${id}tyre`}>
          <stop offset="0.6" stopColor="#1d1f2c" /><stop offset="0.86" stopColor="#0c0d15" /><stop offset="1" stopColor="#2c2f40" />
        </radialGradient>
        <radialGradient id={`${id}mapbg`}>
          <stop offset="0" stopColor="#0d1022" stopOpacity="0.55" /><stop offset="1" stopColor="#0d1022" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={VW} height={VH} fill={`url(#${id}sky)`} transform="translate(0 -46)" />
      <circle cx="246" cy="132" r="92" fill={`url(#${id}glow)`} />
      <circle cx="246" cy="130" r="13" fill="#fff0dc" />

      {/* grandstands and floodlights */}
      <g ref={stands}>
        {[0, 320].map(o => (
          <g key={o} transform={`translate(${o} 0)`} fill="#3a2c3c">
            <path d="M0 142V126H34L40 112H122L130 126H176V142z" />
            <path d="M40 112L46 101H126L122 112z" fill="#2c2435" />
            <path d="M196 142V120L214 114H300V142z" />
            <path d="M206 112L212 105H304V112z" fill="#2c2435" />
            {[18, 158, 186, 312].map(x => (
              <g key={x}><rect x={x} y="78" width="1.6" height="64" /><rect x={x - 5} y="74" width="11.6" height="6" rx="1" fill="#ffd9b0" /></g>
            ))}
            {[0, 1, 2].map(r => (
              <path key={r} d={`M${46 + r * 2} ${117 + r * 6}H${118}`} stroke="#8c5a52" strokeWidth="1.4" strokeDasharray="1.6 2.6" opacity="0.7" />
            ))}
            {[0, 1, 2].map(r => (
              <path key={`b${r}`} d={`M216 ${119 + r * 6}H296`} stroke="#8c5a52" strokeWidth="1.4" strokeDasharray="1.6 2.6" opacity="0.7" />
            ))}
          </g>
        ))}
      </g>

      {/* barrier */}
      <rect y="138" width={VW} height="28" fill="#1f2032" />
      <rect y="138" width={VW} height="1.4" fill="#ff9e74" opacity="0.7" />
      <g ref={wall}>
        {[0, 160, 320].map(o => (
          <g key={o} transform={`translate(${o} 0)`}>
            <rect x="6" y="144" width="68" height="16" rx="1.5" fill="#2b2d42" />
            <rect x="86" y="144" width="68" height="16" rx="1.5" fill="#343750" />
            <rect x="96" y="150.5" width="34" height="3" rx="1.5" fill="#5b5f7c" />
            <rect x="16" y="150.5" width="22" height="3" rx="1.5" fill="#4b4f69" />
          </g>
        ))}
      </g>

      {/* kerb and road */}
      <rect y="166" width={VW} height="60" fill={`url(#${id}road)`} />
      <g ref={kerb}>
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M${i * 36} 166h18l-3 5.5h-18z`} fill="#e9cfc2" opacity="0.8" />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M${i * 36 + 18} 166h18l-3 5.5h-18z`} fill="#c9441b" opacity="0.9" />
        ))}
      </g>
      <g ref={dash}>
        {[0, 1, 2, 3, 4].map(i => <rect key={i} x={i * 96} y="213" width="46" height="2" rx="1" fill="#fff" opacity="0.16" />)}
      </g>

      {/* car */}
      <g transform="translate(160 198) scale(1.32)">
        <ellipse cx="0" cy="0.8" rx="92" ry="3.6" fill="#07080f" opacity="0.6" />
        <g ref={air} stroke="#ffe6d6" strokeLinecap="round" strokeWidth="0.7" strokeDasharray="26 150" opacity="0">
          <path d="M150 -37H-190" strokeOpacity="0.45" /><path d="M150 -14H-190" strokeOpacity="0.25" strokeDasharray="40 136" /><path d="M150 -44H-190" strokeOpacity="0.25" strokeDasharray="14 162" />
        </g>
        <g ref={car}>
          <F1Body id={id} />
        </g>
        <Wheel id={id} x={-56} r={12.4} spokes={rear} />
        <Wheel id={id} x={56} r={12} spokes={front} />
      </g>

      {/* lap map */}
      <ellipse cx="72" cy="42" rx="130" ry="74" fill={`url(#${id}mapbg)`} />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={LAP} stroke="#fff" strokeOpacity="0.28" strokeWidth="3" />
        <path ref={lap} d={LAP} stroke={CORAL} strokeWidth="3" pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />
        <path d="M27 55.5L33.4 49" stroke="#fff" strokeWidth="1.6" />
      </g>
      <g ref={dot}><circle r="5.4" fill="#fff" opacity="0.25" /><circle r="3.2" fill="#fff" /></g>
    </Scene>
  )
}

/* Side profile, nose to the right, ground at y = 0. Built to the real
   proportions of a current car: 5.6 m long, 3.6 m wheelbase, under a metre high. */
function F1Body({ id }) {
  return (
    <g>
      {/* floor and diffuser */}
      <path d="M-66 -7L-58 -2.6H40L46 -4.6V-6H-50z" fill="#0f111c" />
      <path d="M-44 -2.6H38" stroke="#ff6a3d" strokeWidth="0.7" opacity="0.8" />
      {/* suspension */}
      <g stroke="#10121d" strokeWidth="1.1"><path d="M44 -14L56 -11M42 -9L56 -12M-40 -12L-56 -13M-42 -18L-56 -11" /></g>
      {/* rear wing */}
      <path d="M-79 -33H-63.5L-61.5 -29L-66 -15L-72 -7H-77z" fill="#1c1f2e" />
      <path d="M-79 -33H-63.5L-62.6 -31H-79z" fill={CORAL} />
      <path d="M-66 -20L-52 -14" stroke="#1c1f2e" strokeWidth="1.6" />
      <rect x="-80.5" y="-15.5" width="2.2" height="3.2" rx="0.6" fill="#ff4a2a" />
      {/* engine cover, airbox, cockpit, nose */}
      <path
        d="M-70 -11C-62 -15 -50 -17.6 -40 -20.5L-14 -31.2C-11 -32.6 -6.4 -32.8 -5 -31L-2.6 -24.6C2 -23 6 -21.6 10 -21.4L24 -21C40 -19 62 -13.6 84 -7.8C86.6 -7 86.4 -4.8 83.6 -4.8L62 -6.6C48 -8 40 -8 34 -6.4L-46 -5.4C-56 -5.6 -64 -7.6 -70 -11z"
        fill={`url(#${id}body)`}
      />
      {/* spine highlight */}
      <path d="M-58 -16.2C-48 -18 -40 -20.6 -14 -31.2C-11 -32.4 -7 -32.6 -5.4 -31.2" fill="none" stroke="#ffd9c6" strokeWidth="0.8" opacity="0.85" />
      <path d="M26 -20.6C42 -18.4 62 -13.2 83 -7.6" fill="none" stroke="#ffd9c6" strokeWidth="0.8" opacity="0.85" />
      {/* sidepod with undercut */}
      <path d="M14 -16.6C8 -18.4 -2 -18.4 -10 -17.4C-24 -15.6 -38 -11.6 -50 -7.4L-42 -5.6H-6C2 -6 6 -9.4 12 -10.4C15.6 -11 16.4 -15.4 14 -16.6z" fill="#9c2c08" />
      <path d="M14 -16.6C8 -18.4 -2 -18.4 -10 -17.4C-20 -16.3 -30 -14 -40 -10.8C-26 -13 -8 -14.4 13.6 -12.4C15.2 -13.6 15.4 -15.8 14 -16.6z" fill="#ff8157" />
      <path d="M14.6 -16.2C16.2 -14.8 15.4 -11.2 12.4 -10.5L11 -16.8z" fill="#0f111c" />
      {/* white livery flash */}
      <path d="M-46 -16.4L-18 -27.4L-14.6 -26.4L-34 -17.2z" fill="#fff" opacity="0.92" />
      <path d="M44 -14.6L78 -7.2L62 -8.2L42 -12z" fill="#fff" opacity="0.92" />
      {/* airbox intake */}
      <path d="M-5 -31L-2.8 -25.2L-6 -25.6L-7.6 -31.4z" fill="#0f111c" />
      {/* cockpit, helmet, halo */}
      <path d="M-3 -24.4C3 -22.4 8 -21.4 21 -21.2L18 -18.6H2z" fill="#0f111c" />
      <path d="M1.4 -22.6C1 -28 5 -29.6 8 -29C11.4 -28.4 12.4 -25.6 12 -22z" fill="#f5f3ef" />
      <path d="M7.8 -27.2L12.2 -26.4L12.2 -23.8L7.6 -24.4z" fill="#141623" />
      <path d="M2 -25.6L7.4 -25.2" stroke={CORAL} strokeWidth="1.1" />
      <path d="M-4.6 -27.8C2 -31.8 11 -31.4 16.4 -27.4L23.4 -20.8" fill="none" stroke="#12141f" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-4 -28.6C2 -32.2 11 -31.9 16.2 -28.2" fill="none" stroke="#8a8fa8" strokeWidth="0.5" />
      {/* mirror */}
      <path d="M25 -20.4L26.6 -23.4" stroke="#12141f" strokeWidth="0.8" />
      <path d="M24.6 -25.6H29.4L28.6 -23H25z" fill={CORAL} />
      {/* front wing */}
      <path d="M70 -3.4L77 -5.6L96 -5L97 -1.9H70z" fill={`url(#${id}carbon)`} />
      <path d="M78 -10.4H86.5L95 -7.4L97 -1.9H89.5L86 -6.4z" fill={CORAL} />
      <path d="M80 -9.4H86L93.6 -6.8" fill="none" stroke="#ffd9c6" strokeWidth="0.6" />
    </g>
  )
}

function Wheel({ id, x, r, spokes }) {
  return (
    <g transform={`translate(${x} ${-r})`}>
      <circle r={r} fill={`url(#${id}tyre)`} />
      <circle r={r * 0.8} fill="none" stroke={CORAL} strokeWidth="0.8" opacity="0.9" />
      <circle r={r * 0.62} fill="#3a3e54" />
      <g ref={spokes}>
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M-0.9 0L-0.5 ${-r * 0.6}H0.5L0.9 0z`} fill="#9197b2" transform={`rotate(${(i * 360) / 7})`} />
        ))}
      </g>
      <circle r={r * 0.16} fill="#dfe2ec" />
      {/* fixed light from the sun side */}
      <path d={`M${-r * 0.7} ${-r * 0.68}A${r * 0.97} ${r * 0.97} 0 0 1 ${r * 0.7} ${-r * 0.68}`} fill="none" stroke="#ffb18f" strokeWidth="0.7" opacity="0.6" />
    </g>
  )
}
