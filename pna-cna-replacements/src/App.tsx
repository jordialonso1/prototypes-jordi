import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const PROTOTYPE_URL = './prototype/index.html'
const DEVICE_WIDTH = 390
const DEVICE_HEIGHT = 844
const PAGE_BOTTOM_PADDING = 32
const PAGE_SIDE_PADDING = 16
const MIN_SCALE = 0.3

/* What we are prototyping. "Currently live" is how the app behaves today; new
   design proposals get added here as further options and reuse the same screens,
   so stakeholders can compare them with the live behaviour. */
const OPTIONS = [
  { id: 'live', label: 'Currently live' },
  { id: 'explorations-1', label: 'Explorations - Iteration 1' },
  { id: 'explorations-2', label: 'Explorations - Iteration 2' },
] as const

type OptionId = (typeof OPTIONS)[number]['id']

/* The use cases of the Cart screen that exist in the app today. */
const USE_CASES = [
  { id: 'regular', label: 'Regular cart' },
  { id: 'cna', label: 'Missing customisation (CNA)' },
  { id: 'pna', label: 'Out of stock (PNA)' },
] as const

type UseCaseId = (typeof USE_CASES)[number]['id']

/* Full screen (to test on a phone): the prototype fills the whole screen. Holding two fingers
   for 2 seconds leaves it. The touches that matter happen inside the iframes (the cart and the
   store / product views it opens, all same-origin), so the listeners go into each of them. */
const EXIT_HOLD_MS = 2000
const FULLSCREEN_STYLE_ID = 'fs-style'
const FULLSCREEN_CSS =
  '.prototype-viewport{max-width:none!important;max-height:none!important;height:100dvh!important;min-height:100dvh!important}'

function allWindows(win: Window, out: Window[] = []): Window[] {
  out.push(win)
  for (let i = 0; i < win.frames.length; i++) {
    try {
      const child = win.frames[i]
      void child.document
      allWindows(child, out)
    } catch {
      /* cross-origin frame: ignore */
    }
  }
  return out
}

/* The page never scrolls: the 390x844 device is scaled down (never up) to fit
   the space left under the header. The first dropdown picks the option being
   prototyped, the second the use case of the Cart screen it shows. */
export default function App() {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const sideRef = useRef<HTMLElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const [option, setOption] = useState<OptionId>('live')
  const [useCase, setUseCase] = useState<UseCaseId>('regular')
  const [manyPnas, setManyPnas] = useState(false)
  const [scale, setScale] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [hint, setHint] = useState(false)

  const post = useCallback((screen: UseCaseId) => {
    frameRef.current?.contentWindow?.postMessage(
      { type: 'goto-screen', screen },
      window.location.origin,
    )
  }, [])

  const postOption = useCallback((next: OptionId) => {
    frameRef.current?.contentWindow?.postMessage(
      { type: 'goto-option', option: next },
      window.location.origin,
    )
  }, [])

  const postMany = useCallback((value: boolean) => {
    frameRef.current?.contentWindow?.postMessage(
      { type: 'set-many', value },
      window.location.origin,
    )
  }, [])

  const reset = useCallback((screen: UseCaseId) => {
    frameRef.current?.contentWindow?.postMessage(
      { type: 'reset-screen', screen },
      window.location.origin,
    )
  }, [])


  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    setFullscreen(false)
  }, [])

  const enterFullscreen = useCallback(() => {
    setFullscreen(true)
    // Real fullscreen where the browser allows it (Android, desktop); iOS keeps the page-sized overlay.
    void document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFullscreen(false)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  /* While in full screen: size the inner pages to the screen and watch for the two-finger hold. */
  useEffect(() => {
    if (!fullscreen) return
    setHint(true)
    const hintTimer = window.setTimeout(() => setHint(false), 3500)
    let holdTimer: number | undefined
    const clear = () => {
      window.clearTimeout(holdTimer)
      holdTimer = undefined
    }
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        if (holdTimer === undefined) holdTimer = window.setTimeout(exitFullscreen, EXIT_HOLD_MS)
      } else clear()
    }
    const wired = new WeakSet<Document>()
    const wire = () => {
      const root = frameRef.current?.contentWindow
      const wins = [window, ...(root ? allWindows(root) : [])]
      wins.forEach((w) => {
        const doc = w.document
        if (wired.has(doc)) return
        wired.add(doc)
        doc.addEventListener('touchstart', onTouch, { passive: true })
        doc.addEventListener('touchend', onTouch, { passive: true })
        doc.addEventListener('touchcancel', clear, { passive: true })
        if (w !== window && !doc.getElementById(FULLSCREEN_STYLE_ID)) {
          const st = doc.createElement('style')
          st.id = FULLSCREEN_STYLE_ID
          st.textContent = FULLSCREEN_CSS
          doc.head.appendChild(st)
        }
      })
    }
    wire()
    const poll = window.setInterval(wire, 400) // picks up the store / product views when they open
    return () => {
      window.clearInterval(poll)
      window.clearTimeout(hintTimer)
      clear()
      const root = frameRef.current?.contentWindow
      const wins = [window, ...(root ? allWindows(root) : [])]
      wins.forEach((w) => {
        const doc = w.document
        doc.removeEventListener('touchstart', onTouch)
        doc.removeEventListener('touchend', onTouch)
        doc.removeEventListener('touchcancel', clear)
        doc.getElementById(FULLSCREEN_STYLE_ID)?.remove()
      })
      setHint(false)
    }
  }, [fullscreen, exitFullscreen])

  /* Fit the device into the viewport (same approach as the AI label prototype):
     scale it down, never up. */
  useLayoutEffect(() => {
    const update = () => {
      const slot = slotRef.current
      if (!slot) return
      const availableHeight =
        window.innerHeight - slot.getBoundingClientRect().top - PAGE_BOTTOM_PADDING
      const availableWidth = window.innerWidth - PAGE_SIDE_PADDING * 2
      const fit = Math.min(availableHeight / DEVICE_HEIGHT, availableWidth / DEVICE_WIDTH)
      setScale(Math.min(1, Math.max(MIN_SCALE, fit)))
    }
    update()
    window.addEventListener('resize', update)
    const observer = new ResizeObserver(update)
    if (sideRef.current) observer.observe(sideRef.current)
    return () => {
      window.removeEventListener('resize', update)
      observer.disconnect()
    }
  }, [])

  return (
    <main className="page">
      <aside className="page__side" ref={sideRef}>
        <header className="page__header">
          <h1 className="page__title">PNA / CNA replacements</h1>
        </header>
        <label className="page__select">
          <span>Version</span>
          <select
            value={option}
            onChange={(e) => {
              const next = e.target.value as OptionId
              setOption(next)
              postOption(next)
            }}
          >
            {OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="page__select">
          <span>Use case</span>
          <select
            value={useCase}
            onChange={(e) => {
              const next = e.target.value as UseCaseId
              setUseCase(next)
              post(next)
            }}
          >
            {USE_CASES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        {useCase === 'pna' && option !== 'live' && (
          <label className="page__check">
            <input
              type="checkbox"
              checked={manyPnas}
              onChange={(e) => {
                setManyPnas(e.target.checked)
                postMany(e.target.checked)
              }}
            />
            Many PNAs scenario
          </label>
        )}
        <div className="page__actions">
          <button type="button" className="page__reset" onClick={() => reset(useCase)}>
            Reset
          </button>
          <button type="button" className="page__reset" onClick={enterFullscreen}>
            Full screen
          </button>
        </div>
      </aside>
      <div
        className={fullscreen ? 'device-slot device-slot--fs' : 'device-slot'}
        ref={slotRef}
        style={fullscreen ? undefined : { width: DEVICE_WIDTH * scale, height: DEVICE_HEIGHT * scale }}
      >
        <div
          className={fullscreen ? 'device device--fs' : 'device'}
          style={fullscreen ? undefined : { width: DEVICE_WIDTH, height: DEVICE_HEIGHT, transform: `scale(${scale})` }}
        >
          <iframe
            ref={frameRef}
            className="device__screen"
            title="Cart prototype"
            src={PROTOTYPE_URL}
            onLoad={() => {
              postOption(option)
              postMany(manyPnas)
              post(useCase)
            }}
          />
        </div>
        {fullscreen && hint && <div className="fs-hint">Hold two fingers for 2 seconds to exit</div>}
      </div>
    </main>
  )
}
