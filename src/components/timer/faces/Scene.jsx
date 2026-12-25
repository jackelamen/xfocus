import { Readout, Caption } from './shared.jsx'

/* Frame shared by the four journeys. They all happen at the same hour, dusk,
   so they read as one set in either theme: ink above, coral at the horizon. */
export const VW = 320
export const VH = 226

export default function Scene({ id, size, display, stateLabel, ink, inkSoft, overColor, overtime, dark, paused, still, children }) {
  return (
    <div className="flex flex-col items-center" style={{ width: size, height: size }}>
      <div
        className="relative overflow-hidden"
        style={{
          width: size, height: (size * VH) / VW, borderRadius: size * 0.075,
          boxShadow: dark ? '0 0 0 1px rgba(255,255,255,0.08), 0 14px 36px rgba(0,0,0,0.5)' : '0 1px 2px rgba(28,31,51,0.2), 0 12px 26px rgba(28,31,51,0.18)',
        }}
      >
        <svg width="100%" height="100%" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }} aria-hidden>
          <defs>
            <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#141830" />
              <stop offset="0.38" stopColor="#38304a" />
              <stop offset="0.64" stopColor="#a04e44" />
              <stop offset="0.82" stopColor="#f58a5c" />
              <stop offset="1" stopColor="#ffcfa6" />
            </linearGradient>
            <radialGradient id={`${id}glow`}>
              <stop offset="0" stopColor="#ffe3c4" stopOpacity="0.95" />
              <stop offset="0.25" stopColor="#ffb588" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ff8a5c" stopOpacity="0" />
            </radialGradient>
          </defs>
          {children}
        </svg>
        <div className="absolute inset-0 pointer-events-none" style={{ background: '#0d0f1d', opacity: paused ? 0.38 : 0, transition: 'opacity 0.7s ease' }} />
      </div>
      <div className="flex-1 flex flex-col items-center justify-center" style={{ paddingTop: size * 0.02 }}>
        <Readout display={display} size={size * 0.155} color={overtime ? overColor : ink} dim={paused} still={still} />
        <Caption label={stateLabel} color={inkSoft} size={size} />
      </div>
    </div>
  )
}
