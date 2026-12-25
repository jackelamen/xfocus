import { useRef, useState } from 'react'
import { useFaceFrame } from './engine.js'
import { Caption, CORAL } from './shared.jsx'

/* Flip: a split-flap clock. One physical leaf falls from the top half to the
   bottom, carrying the old digit on its front and the new one on its back,
   darkening as it turns away from the light and settling with a small bounce. */
export default function FlipFace({ frame, display, stateLabel, inkSoft, dark, size, fill, paused, overtime, still }) {
  const bar = useRef(null)
  useFaceFrame(frame, ({ p }) => {
    if (bar.current) bar.current.style.transform = `scaleX(${p})`
  }, 30)

  const chars = display.split('')
  const digits = chars.filter(c => /\d/.test(c)).length
  const gap = size * 0.018
  const colonW = size * 0.05
  const signW = size * 0.07
  const extra = colonW + (display.startsWith('+') ? signW : 0) + gap * (chars.length - 1)
  const cardW = Math.min(size * (fill ? 0.25 : 0.225), (size - extra) / digits)
  const cardH = cardW * 1.56
  const width = cardW * digits + extra
  const color = overtime ? '#ff8a63' : '#f4f2ee'

  return (
    <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <div className="flex items-center" style={{ gap, opacity: paused ? 0.6 : 1, transition: 'opacity 0.5s ease' }}>
        {chars.map((c, i) => {
          const key = chars.length - i
          if (c === ':') return <Colon key={key} w={colonW} h={cardH} color={dark ? '#8d91a6' : '#1c1f33'} />
          if (c === '+') return <span key={key} style={{ width: signW, textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: signW * 1.4, color: CORAL }}>+</span>
          return <FlipCard key={key} char={c} w={cardW} h={cardH} color={color} dark={dark} still={still} />
        })}
      </div>
      <div style={{ width, height: 4, borderRadius: 4, marginTop: size * 0.06, overflow: 'hidden', background: dark ? 'rgba(255,255,255,0.10)' : 'rgba(28,31,51,0.09)' }}>
        <div ref={bar} style={{ height: '100%', borderRadius: 4, background: CORAL, transformOrigin: 'left', transform: 'scaleX(0)' }} />
      </div>
      <Caption label={stateLabel} color={inkSoft} size={size} />
    </div>
  )
}

function Colon({ w, h, color }) {
  const d = Math.max(4, h * 0.075)
  return (
    <div className="flex flex-col items-center justify-center" style={{ width: w, height: h, gap: h * 0.15 }}>
      <i style={{ width: d, height: d, borderRadius: '50%', background: color }} />
      <i style={{ width: d, height: d, borderRadius: '50%', background: color }} />
    </div>
  )
}

const TOP = 'linear-gradient(180deg, #3a3e52 0%, #2b2e40 100%)'
const BOTTOM = 'linear-gradient(180deg, #232636 0%, #2d3044 100%)'

function Half({ which, value, h, color, r, style, className, children }) {
  const top = which === 'top'
  return (
    <div
      className={`absolute left-0 right-0 overflow-hidden ${className || ''}`}
      style={{
        height: h / 2, [top ? 'top' : 'bottom']: 0,
        background: top ? TOP : BOTTOM,
        borderRadius: top ? `${r}px ${r}px 0 0` : `0 0 ${r}px ${r}px`,
        boxShadow: top ? 'inset 0 1px 0 rgba(255,255,255,0.16)' : 'inset 0 -1px 0 rgba(255,255,255,0.05)',
        ...style,
      }}
    >
      <span
        className="tabular-nums select-none absolute left-0 right-0 text-center"
        style={{ top: top ? 0 : -h / 2, height: h, lineHeight: `${h}px`, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: h * 0.72, letterSpacing: '-0.02em', color }}
      >
        {value}
      </span>
      {children}
    </div>
  )
}

function FlipCard({ char, w, h, color, dark, still }) {
  const [st, setSt] = useState({ cur: char, prev: char, n: 0 })
  if (st.cur !== char) setSt({ cur: char, prev: st.cur, n: st.n + 1 })
  const r = h * 0.1
  const base = { h, r, color }
  const moving = st.n > 0 && !still

  return (
    <div
      className="relative"
      style={{
        width: w, height: h, perspective: h * 4, borderRadius: r,
        boxShadow: dark ? '0 10px 24px rgba(0,0,0,0.5)' : '0 1px 2px rgba(28,31,51,0.25), 0 10px 22px rgba(28,31,51,0.20)',
      }}
    >
      <Half {...base} which="top" value={st.cur} />
      <Half {...base} which="bottom" value={moving ? st.prev : st.cur} />
      {moving && (
        <div key={st.n} className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
          {/* new lower half is revealed for good once the leaf lands on it */}
          <Half {...base} which="bottom" value={st.prev}>
            <span className="xf-flip-cast absolute inset-0" style={{ background: '#05060c' }} />
          </Half>
          <div className="xf-flip-leaf absolute left-0 right-0 top-0" style={{ height: h / 2, transformStyle: 'preserve-3d', transformOrigin: '50% 100%' }}>
            <Half {...base} which="top" value={st.prev} style={{ backfaceVisibility: 'hidden', top: 0 }}>
              <span className="xf-flip-shade absolute inset-0" style={{ background: '#05060c' }} />
            </Half>
            <Half {...base} which="bottom" value={st.cur} style={{ backfaceVisibility: 'hidden', bottom: 0, transform: 'rotateX(180deg)' }}>
              <span className="xf-flip-lift absolute inset-0" style={{ background: '#fff' }} />
            </Half>
          </div>
        </div>
      )}
      {/* hinge */}
      <div className="absolute left-0 right-0 pointer-events-none" style={{ top: h / 2 - 1, height: 2, background: 'rgba(8,9,18,0.85)' }} />
      <div className="absolute pointer-events-none" style={{ top: h / 2 - h * 0.05, left: 0, width: Math.max(2, w * 0.05), height: h * 0.1, borderRadius: '0 2px 2px 0', background: '#12141f' }} />
      <div className="absolute pointer-events-none" style={{ top: h / 2 - h * 0.05, right: 0, width: Math.max(2, w * 0.05), height: h * 0.1, borderRadius: '2px 0 0 2px', background: '#12141f' }} />
    </div>
  )
}
