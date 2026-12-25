import { useId, useRef } from 'react'
import { useFaceFrame, seeded, smooth, lerp } from './engine.js'
import Scene, { VW, VH } from './Scene.jsx'
import { CORAL } from './shared.jsx'

/* Rocket: one continuous ascent. Lift off at dusk, the sky thins to black,
   Earth's limb curves away below and the Moon grows ahead. The altitude scale
   on the right is the session. */
const rnd = seeded(77)
const LAYERS = [[34, 5, 0.55, 0.5], [22, 12, 0.85, 0.7], [10, 26, 1.25, 1]].map(([n, speed, r, o]) => ({
  speed, r, o, stars: Array.from({ length: n }, () => [rnd() * VW, rnd() * VH]),
}))
const SCALE = { top: 26, bottom: 200 }

export default function RocketFace({ frame, ...ui }) {
  const id = useId().replace(/:/g, '')
  const layers = useRef([]), space = useRef(null), field = useRef(null), ground = useRef(null)
  const earth = useRef(null), moon = useRef(null), ship = useRef(null), sun = useRef(null)
  const outer = useRef(null), inner = useRef(null), plume = useRef(null), smoke = useRef([])
  const fill = useRef(null), mark = useRef(null)

  useFaceFrame(frame, ({ p, energy, travel }) => {
    const dark = smooth(0.02, 0.3, p)
    space.current.setAttribute('opacity', dark)
    field.current.setAttribute('opacity', 0.15 + 0.85 * dark)
    sun.current.setAttribute('opacity', 1 - dark)
    LAYERS.forEach((l, i) => {
      const y = (travel * l.speed) % VH
      layers.current[i].setAttribute('transform', `translate(0 ${y})`)
    })
    // The pad drops out of frame during the first few percent.
    ground.current.setAttribute('transform', `translate(0 ${150 * smooth(0.002, 0.07, p) + 60 * smooth(0.05, 0.12, p)})`)
    const e = smooth(0.1, 0.32, p)
    earth.current.setAttribute('opacity', e)
    earth.current.setAttribute('transform', `translate(150 ${lerp(470, 560, smooth(0.15, 0.95, p))})`)
    const m = smooth(0.2, 1, p)
    moon.current.setAttribute('opacity', smooth(0.12, 0.3, p))
    moon.current.setAttribute('transform', `translate(${lerp(232, 226, m)} ${lerp(38, 58, m)}) scale(${lerp(0.2, 1, m)})`)

    const sway = energy * Math.sin(travel * 0.55)
    const lift = -16 * smooth(0, 0.05, p)
    ship.current.setAttribute('transform', `translate(${128 + sway * 1.5} ${128 + lift + energy * Math.sin(travel * 0.8)}) rotate(${sway * 0.7 + 5 * smooth(0.15, 0.6, p)})`)

    // Plume length breathes on layered sines: alive, but not a strobe.
    const f = 1 + 0.07 * Math.sin(travel * 17) + 0.05 * Math.sin(travel * 29 + 1)
    const len = 56 * f, core = 34 * (1 + 0.08 * Math.sin(travel * 23 + 2))
    const wide = lerp(1, 1.7, dark)   // exhaust fans out as air pressure drops
    outer.current.setAttribute('d', `M-5.4 0C${-9 * wide} ${len * 0.34} ${-5 * wide} ${len * 0.72} 0 ${len}C${5 * wide} ${len * 0.72} ${9 * wide} ${len * 0.34} 5.4 0z`)
    inner.current.setAttribute('d', `M-3.4 0C${-5 * wide} ${core * 0.36} -2.4 ${core * 0.75} 0 ${core}C2.4 ${core * 0.75} ${5 * wide} ${core * 0.36} 3.4 0z`)
    plume.current.setAttribute('transform', `translate(0 47) scale(${energy} ${energy})`)
    // Exhaust cloud only exists low in the atmosphere.
    const smokeO = energy * (1 - smooth(0.03, 0.14, p))
    smoke.current.forEach((el, i) => {
      const t = (travel * 0.45 + i / smoke.current.length) % 1
      const side = i % 2 ? 1 : -1
      el.setAttribute('cx', side * t * (22 + i * 3))
      el.setAttribute('cy', 44 + t * 34)
      el.setAttribute('r', 8 + t * 24)
      el.setAttribute('opacity', smokeO * 0.85 * Math.sin(Math.PI * t))
    })

    const y = lerp(SCALE.bottom, SCALE.top, p)
    fill.current.setAttribute('y', y)
    fill.current.setAttribute('height', SCALE.bottom - y)
    mark.current.setAttribute('transform', `translate(298 ${y})`)
  })

  return (
    <Scene id={id} {...ui}>
      <defs>
        <radialGradient id={`${id}space`} cx="0.5" cy="1" r="1.1">
          <stop offset="0" stopColor="#262a4a" /><stop offset="0.5" stopColor="#12152b" /><stop offset="1" stopColor="#090b18" />
        </radialGradient>
        <linearGradient id={`${id}hull`}>
          <stop offset="0" stopColor="#8b8ea6" /><stop offset="0.22" stopColor="#ffffff" /><stop offset="0.55" stopColor="#e3e5ee" /><stop offset="1" stopColor="#6d7089" />
        </linearGradient>
        <linearGradient id={`${id}dark`}>
          <stop offset="0" stopColor="#23263a" /><stop offset="0.25" stopColor="#5a5f7a" /><stop offset="1" stopColor="#141627" />
        </linearGradient>
        <linearGradient id={`${id}nose`}>
          <stop offset="0" stopColor="#c23c10" /><stop offset="0.25" stopColor="#ff9068" /><stop offset="0.6" stopColor={CORAL} /><stop offset="1" stopColor="#9c2c08" />
        </linearGradient>
        <linearGradient id={`${id}fire`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd9a8" /><stop offset="0.35" stopColor="#ff8a4d" /><stop offset="1" stopColor="#ff5a2a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}core`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#ffe9c4" /><stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}smoke`}><stop offset="0" stopColor="#ffe6d4" /><stop offset="0.55" stopColor="#f2b79c" stopOpacity="0.6" /><stop offset="1" stopColor="#c98a80" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}moon`} cx="0.32" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fffaf0" /><stop offset="0.5" stopColor="#d9d4cd" /><stop offset="1" stopColor="#4d4b5e" />
        </radialGradient>
        <radialGradient id={`${id}earth`}>
          <stop offset="0.93" stopColor="#1c2a4a" /><stop offset="0.975" stopColor="#3d5a86" /><stop offset="1" stopColor="#bcd3ea" />
        </radialGradient>
        <radialGradient id={`${id}air`}>
          <stop offset="0.93" stopColor="#9dc0e6" stopOpacity="0.6" /><stop offset="1" stopColor="#9dc0e6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={VW} height={VH} fill={`url(#${id}sky)`} />
      <circle ref={sun} cx="236" cy="184" r="80" fill={`url(#${id}glow)`} />
      <rect ref={space} width={VW} height={VH} fill={`url(#${id}space)`} opacity="0" />
      <g ref={field} fill="#fff">
        {LAYERS.map((l, i) => (
          <g key={i} ref={el => { layers.current[i] = el }} opacity={l.o}>
            {[-VH, 0].map(o => l.stars.map(([x, y], j) => <circle key={`${o}${j}`} cx={x} cy={y + o} r={l.r} />))}
          </g>
        ))}
      </g>

      <g ref={moon} opacity="0">
        <circle r="66" fill="#fff6e6" opacity="0.06" /><circle r="52" fill="#fff6e6" opacity="0.06" />
        <circle r="42" fill={`url(#${id}moon)`} />
        {/* the maria: broad overlapping seas, as they really sit */}
        <g fill="#7f7b88" opacity="0.32">
          <path d="M-26 -14C-22 -26 -8 -30 0 -24C6 -20 4 -12 -3 -10C-8 -9 -10 -4 -16 -3C-23 -2 -28 -7 -26 -14z" />
          <path d="M4 -20C10 -25 20 -22 21 -15C22 -10 28 -9 30 -3C32 4 24 8 18 4C13 1 6 0 4 -6C2 -11 0 -16 4 -20z" />
          <path d="M-34 -2C-31 -6 -26 0 -20 2C-13 4 -12 12 -18 15C-26 18 -36 8 -34 -2z" />
          <path d="M-8 6C-3 3 4 6 4 11C4 16 -4 17 -8 14C-11 12 -11 8 -8 6z" />
        </g>
        <g fill="#fffaf0" opacity="0.6"><circle cx="-4" cy="28" r="2.4" /><circle cx="14" cy="18" r="1.4" /><circle cx="-14" cy="-8" r="1.2" /></g>
        <path d="M-4 28L-16 14M-4 28L10 10M-4 28L-2 8M-4 28L14 30" stroke="#fffaf0" strokeWidth="0.8" opacity="0.28" />
      </g>

      <g ref={earth} opacity="0">
        <circle r="322" fill={`url(#${id}air)`} />
        <circle r="300" fill={`url(#${id}earth)`} />
      </g>

      <g ref={ground}>
        <path d="M0 196C60 190 120 192 180 193S280 190 320 194V480H0z" fill="#2a2234" />
        <path d="M0 206C80 200 220 204 320 203V480H0z" fill="#191a2a" />
        <g stroke="#191a2a" fill="none">
          <path d="M168 203V74M180 203V74" strokeWidth="2.6" />
          <path d={Array.from({ length: 12 }, (_, i) => `M168 ${82 + i * 10}L180 ${92 + i * 10}M180 ${82 + i * 10}L168 ${92 + i * 10}`).join('')} strokeWidth="1" />
          <path d="M168 104H140M168 148H140" strokeWidth="3" />
          <path d="M174 74V56" strokeWidth="1.2" />
        </g>
        <path d="M98 203L106 181H150L158 203z" fill="#191a2a" />
      </g>

      <g ref={ship}>
        {Array.from({ length: 8 }, (_, i) => <circle key={i} ref={el => { smoke.current[i] = el }} fill={`url(#${id}smoke)`} opacity="0" />)}
        <g ref={plume}>
          <path ref={outer} fill={`url(#${id}fire)`} />
          <path ref={inner} fill={`url(#${id}core)`} />
        </g>
        {/* fins */}
        <path d="M-9 28L-17.5 43V48.5L-9 44z" fill="#8f93ad" /><path d="M9 28L17.5 43V48.5L9 44z" fill="#4c5069" />
        {/* engine bells */}
        <path d="M-6.6 44H-1.4L0 50H-8z M1.4 44H6.6L8 50H0z" fill={`url(#${id}dark)`} />
        {/* first stage, interstage, second stage, fairing */}
        <rect x="-9" y="-10" width="18" height="55" fill={`url(#${id}hull)`} />
        <rect x="-9" y="37" width="18" height="8" fill={`url(#${id}dark)`} />
        <rect x="-9" y="-18" width="18" height="8.4" fill={`url(#${id}dark)`} />
        <path d="M-9 -18V-38H9V-18z" fill={`url(#${id}hull)`} />
        <path d="M-9 -38C-9.4 -52 -5 -63 0 -70C5 -63 9.4 -52 9 -38z" fill={`url(#${id}nose)`} />
        <path d="M-9 -38H9M-9 14H9" stroke="#5d6079" strokeWidth="0.6" />
        <rect x="-9" y="20" width="18" height="3" fill={CORAL} />
        {/* grid fins */}
        <path d="M-9 -8H-13.6V-2.6H-9M9 -8H13.6V-2.6H9" fill="#6b7089" />
        <path d="M-2 -6H2.4V8H-2z" fill={CORAL} opacity="0.95" />
      </g>

      {/* altitude */}
      <rect x="296.6" y={SCALE.top} width="2.8" height={SCALE.bottom - SCALE.top} rx="1.4" fill="#fff" opacity="0.22" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={i % 5 ? 288 : 284} y={SCALE.top + (i * (SCALE.bottom - SCALE.top)) / 10 - 0.5} width={i % 5 ? 5 : 9} height="1" fill="#fff" opacity="0.4" />
      ))}
      <rect ref={fill} x="296.6" width="2.8" rx="1.4" fill={CORAL} />
      <g ref={mark}><circle r="5.6" fill="#fff" opacity="0.22" /><circle r="3.2" fill="#fff" /></g>
    </Scene>
  )
}
