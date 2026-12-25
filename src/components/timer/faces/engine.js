import { useLayoutEffect, useRef } from 'react'

/*
 * Animation engine shared by every timer face.
 *
 * Faces render their static SVG once through React, then move it by writing to
 * refs from `draw(frame)`. Nothing re-renders at 60fps, and the loop stops
 * completely when the clock is paused and everything has settled.
 *
 * frame:
 *   p        0..1  session progress, eased so jumps (extend, reset) glide
 *   over     0..   overtime as a fraction of the planned length
 *   dial     secs  time left (or over, or elapsed in flow), eased
 *   elapsed  secs  exact elapsed time, with the fraction
 *   energy   0..1  0 paused, 1 running; ramps, so scenes coast to a stop
 *   travel   secs  distance clock for scrolling scenery, driven by energy
 */

const FLOW_LAP = 3600   // flow has no end, so one lap is an hour

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const approach = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt))

function targets({ getElapsed, elapsedSecs, plannedSecs, flow }) {
  const elapsed = getElapsed ? getElapsed() : elapsedSecs
  if (flow || !plannedSecs) {
    return { elapsed, p: (elapsed % FLOW_LAP) / FLOW_LAP, over: 0, dial: elapsed }
  }
  return {
    elapsed,
    p: Math.min(1, elapsed / plannedSecs),
    over: Math.max(0, elapsed - plannedSecs) / plannedSecs,
    dial: Math.abs(plannedSecs - elapsed),
  }
}

export function useFaceFrame(input, draw, fps = 60) {
  const live = useRef({ input, draw })
  const sim = useRef(null)
  const raf = useRef(0)

  useLayoutEffect(() => {
    live.current = { input, draw }
    const minGap = fps >= 60 ? 0 : 1000 / fps - 4

    const step = (now) => {
      raf.current = 0
      const { input: i, draw: d } = live.current
      const t = targets(i)
      const s = sim.current
      if (now - s.now < minGap) { raf.current = requestAnimationFrame(step); return }
      const dt = Math.min(0.1, Math.max(0, (now - s.now) / 1000))
      s.now = now

      const goal = i.running ? 1 : 0
      s.energy = approach(s.energy, goal, 2.2, dt)
      if (Math.abs(s.energy - goal) < 0.004) s.energy = goal
      // A flow lap wrapping from 1 to 0 should restart, not rewind.
      s.p = s.p - t.p > 0.9 ? t.p : approach(s.p, t.p, 6, dt)
      s.dial = approach(s.dial, t.dial, 6, dt)
      if (Math.abs(s.p - t.p) < 1e-5) s.p = t.p
      if (Math.abs(s.dial - t.dial) < 0.02) s.dial = t.dial
      s.travel += dt * s.energy

      d({ ...s, over: t.over, elapsed: t.elapsed })
      const settled = !i.running && s.energy === 0 && s.p === t.p && s.dial === t.dial
      if (!settled) raf.current = requestAnimationFrame(step)
    }

    if (reduceMotion() || input.still) {
      // One accurate still per render (once a second while running).
      const t = targets(input)
      sim.current = { ...t, energy: 0, travel: 12, now: performance.now() }
      draw(sim.current)
      return
    }
    if (!sim.current) {
      const t = targets(input)
      sim.current = { p: 0, dial: t.dial, energy: 0, travel: t.elapsed, now: performance.now() }
      draw({ ...sim.current, over: t.over, elapsed: t.elapsed })
    }
    if (!raf.current) {
      sim.current.now = Math.max(sim.current.now, performance.now() - 16)
      raf.current = requestAnimationFrame(step)
    }
  })

  // Layout cleanup, so no frame can run after React has cleared the refs.
  useLayoutEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0 }, [])
}

/* ---- small maths ---- */

export const clamp01 = n => Math.min(1, Math.max(0, n))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const polar = (cx, cy, r, deg) => {
  const a = (deg - 90) * Math.PI / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}
export const mixHex = (a, b, t) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  return '#' + [16, 8, 0].map(sh =>
    Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, t)).toString(16).padStart(2, '0')).join('')
}

// Deterministic random, so scenery is identical on every render.
export function seeded(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
}

// Natural ridge line between fixed anchors: midpoint displacement whose
// roughness halves with every subdivision.
export function ridge(anchors, seed, rough, depth = 5) {
  const rnd = seeded(seed)
  let pts = anchors
  let amp = rough
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]]
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
      next.push([(x0 + x1) / 2, (y0 + y1) / 2 + (rnd() - 0.5) * amp], pts[i])
    }
    pts = next
    amp *= 0.52
  }
  return pts
}
export const toPath = pts => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
