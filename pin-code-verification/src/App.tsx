import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const PROTOTYPE_URL = './prototype/index.html'
const DEVICE_WIDTH = 390
const DEVICE_HEIGHT = 844
const MIN_SCALE = 0.4

/* Steps of the flow, in the order of the Figma ("Customer email verification" > New proposal). */
const STATES = [
  { id: 'empty', label: '1. Enter the code (empty)' },
  { id: 'focused', label: '2. Field focused, keyboard suggestion' },
  { id: 'filled', label: '3. Code typed' },
  { id: 'loading', label: '4. Verifying (skeleton)' },
  { id: 'success', label: '5. Verified (success)' },
  { id: 'welcome', label: '6. Welcome back' },
] as const

type StateId = (typeof STATES)[number]['id']

export default function App() {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<StateId>('empty')
  const [scale, setScale] = useState(1)
  const [round, setRound] = useState(0)

  const post = useCallback((type: string, screen?: StateId) => {
    frameRef.current?.contentWindow?.postMessage({ type, screen }, window.location.origin)
  }, [])

  useLayoutEffect(() => {
    const el = slotRef.current
    if (!el) return
    const fit = () => {
      const r = el.getBoundingClientRect()
      setScale(Math.min(1, Math.max(MIN_SCALE, Math.min(r.height / DEVICE_HEIGHT, r.width / DEVICE_WIDTH))))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /* Keep the selector in sync with what the user does inside the prototype. */
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'state-changed') return
      if (STATES.some((s) => s.id === e.data.screen)) setState(e.data.screen)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  return (
    <main className="page">
      <header className="page__header">
        <h1 className="page__title">PIN code verification</h1>
      </header>
      <div className="page__body">
        <aside className="page__side">
          <label className="control">
            State
            <select
              value={state}
              onChange={(e) => {
                const next = e.target.value as StateId
                setState(next)
                post('goto-screen', next)
              }}
            >
              {STATES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn-reset"
            onClick={() => {
              setState('empty')
              setRound(round + 1)
            }}
          >
            Restart flow
          </button>
          <p className="page__hint">
            Tap the code field, then type 4 digits on the keyboard (or tap the WhatsApp suggestion). The code is verified automatically, then Welcome back shows after 1.8 seconds. The State selector jumps to any step.
          </p>
        </aside>
        <section className="page__proto" aria-label="Prototype">
          <div ref={slotRef} className="device-slot">
            <div className="device-box" style={{ width: DEVICE_WIDTH * scale, height: DEVICE_HEIGHT * scale }}>
              <div className="device" style={{ width: DEVICE_WIDTH, height: DEVICE_HEIGHT, transform: `scale(${scale})` }}>
                <iframe
                  key={round}
                  ref={frameRef}
                  className="device__screen"
                  title="PIN code verification prototype"
                  src={PROTOTYPE_URL}
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
