import DigitalFace from './faces/DigitalFace.jsx'
import FlipFace from './faces/FlipFace.jsx'
import RingFace from './faces/RingFace.jsx'
import AnalogFace from './faces/AnalogFace.jsx'
import RaceFace from './faces/RaceFace.jsx'
import FlightFace from './faces/FlightFace.jsx'
import RocketFace from './faces/RocketFace.jsx'
import SummitFace from './faces/SummitFace.jsx'

/*
 * One timer "face", shared by the inline timer, focus mode and the picker.
 *
 *   style       which face (see lib/timerStyles.js)
 *   display     formatted time, e.g. "24:31" or "+01:12"
 *   elapsedSecs, plannedSecs, flow   what the face measures
 *   getElapsed  optional: exact elapsed seconds, for motion between ticks
 *   running, overtime, stateLabel
 *   theme       'light' | 'dark'
 *   size        px square
 *   fill        enlarge the glyphs (landscape zen mode)
 *   still       draw once, never animate (picker thumbnails)
 */
const FACES = {
  digital: DigitalFace, flip: FlipFace, ring: RingFace, analog: AnalogFace,
  racecar: RaceFace, airplane: FlightFace, rocket: RocketFace, hiker: SummitFace,
}

export default function TimerFace({
  style = 'ring', display, elapsedSecs = 0, plannedSecs = 0, flow = false, getElapsed,
  running = false, overtime = false, stateLabel = '', theme = 'light', size = 230, fill = false, still = false,
}) {
  const dark = theme === 'dark'
  const Face = FACES[style] || RingFace
  return (
    <Face
      key={style}
      frame={{ elapsedSecs, plannedSecs, flow, getElapsed, running, still }}
      display={display}
      stateLabel={stateLabel}
      ink={dark ? '#ffffff' : 'var(--ink)'}
      inkSoft={dark ? 'rgba(255,255,255,0.55)' : 'var(--ink-3)'}
      overColor={dark ? '#ff8a63' : 'var(--coral-deep)'}
      dark={dark}
      size={size}
      fill={fill}
      overtime={overtime}
      paused={!running && elapsedSecs > 0}
      still={still}
    />
  )
}
