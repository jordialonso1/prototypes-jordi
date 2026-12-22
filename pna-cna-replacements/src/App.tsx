import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

const PROTOTYPE_URL = './prototype/index.html'
const DEVICE_WIDTH = 390
const DEVICE_HEIGHT = 844
const PAGE_BOTTOM_PADDING = 32
const MIN_SCALE = 0.3
const MOBILE_DEVICE_WIDTH_RATIO = 0.7 /* narrow screens: the device takes 70% of the screen width */
const SIDEBAR_WIDTH = 280
const DEVICES_GAP = 48

/* What we are prototyping. "Currently live" is how the app behaves today; new
   design proposals get added here as further options and reuse the same screens,
   so stakeholders can compare them with the live behaviour. */
const LIVE_LABEL = 'Currently live'
/* "Currently live" is not a choice: it is always shown in the second screen, to the right, to compare against. */
const OPTIONS = [
  { id: 'explorations-1', label: 'New proposal - Iteration 1' },
  { id: 'explorations-2', label: 'Discarded exploration' },
] as const

type OptionId = 'live' | (typeof OPTIONS)[number]['id']

/* The use cases of the Cart screen that exist in the app today. */
const USE_CASES = [
  { id: 'regular', label: 'Regular cart' },
  { id: 'pna', label: 'Product not available (PNA)' },
  { id: 'cna', label: 'Customisation not available (CNA)' },
  { id: 'cnaopt', label: 'Optional customisation not available (CNA optional)' },
  { id: 'both', label: 'Product + Customisation not available (PNA + CNA)' },
] as const

type UseCaseId = (typeof USE_CASES)[number]['id']

/* What each Version changes compared to "Currently live", for the Version + Use case being shown,
   grouped by the screen that is affected (a divider per screen). */
type ChangeGroup = { screen: string; items: string[] }

function changesFor(option: OptionId, useCase: UseCaseId, manyPnas: boolean): ChangeGroup[] {
  if (option === 'live') {
    return [{ screen: 'Cart', items: ['Reference: how the app behaves today. Nothing is changed here, so use it to audit the current design.'] }]
  }
  if (useCase === 'regular') return [{ screen: 'Cart', items: ['No changes: the regular cart is the same as in Currently live.'] }]
  if (useCase === 'both') {
    const copy = 'Title “Some items need review”, description “Items and customisations are unavailable. Replace or update them before checkout.”'
    const checkout =
      'Go to checkout opens the “Check your cart” sheet (Update cart) while both are pending; once only unavailable products are left it opens the PNA sheet (Continue to checkout / Back to cart); once only customisations are left it opens the CNA sheet “Update your customisations” (Back to cart).'
    const fallback =
      'As items are solved the copy follows what is left: only unavailable products → “Some items are not available”; only customisations → “Update your customisations”; nothing left → it collapses and the snackbar says “All products are available”.'
    const flows: ChangeGroup[] = [
      {
        screen: 'Replacement sheet',
        items: ['Replace works as in the PNA use case (opens “Choose a replacement”, Undo in the snackbar).'],
      },
      {
        screen: 'Product view',
        items: ['Review works as in the CNA use case (walks through the missing customizations).'],
      },
    ]
    return [
      {
        screen: 'Cart',
        items:
          option === 'explorations-1'
            ? [
                `Critical banner. ${copy}.`,
                'Unavailable products (Replace) lead the list, followed by the products with customizations to review (Review).',
                fallback,
                checkout,
              ]
            : [
                `Critical section with a carousel at the top. ${copy}.`,
                'The carousel mixes “Not available” cards (Replace) and customization cards (Review); pagination dots below.',
                fallback,
                checkout,
              ],
      },
      ...flows,
    ]
  }
  if (useCase === 'cnaopt') {
    const productView: ChangeGroup = {
      screen: 'Product details page (new from Combos)',
      items: [
        'Update opens the page with the section that has the unavailable optional customization open, the unavailable choice disabled with “Not available” in critical.',
        'Nothing is required: no critical background, no Required tag, no “Required customisations” banner. The button is always “Confirm”, next to the quantity counter.',
      ],
    }
    const checkout = 'Go to checkout stays enabled and opens the checkout directly: no modal blocks it.'
    if (option === 'explorations-1') {
      return [
        {
          screen: 'Cart',
          items: [
            'Warning (yellow) banner “Update your customisations” instead of the critical one.',
            'Each affected product shows how many customizations are affected (“Customisations: 1”) with a warning icon and warning text color, and has an Update button.',
            'An updated product keeps its place; the banner collapses when the last one is updated. Removing or updating shows a snackbar with Undo.',
            checkout,
          ],
        },
        productView,
      ]
    }
    return [
      {
        screen: 'Cart',
        items: [
          'A warning (yellow) section with a carousel at the top of the cart replaces the banner; each card shows “Customisations: N” with warning icon and color and an Update button.',
          'An updated product leaves the section and fades into the list below; the last one collapses the section.',
          checkout,
        ],
      },
      productView,
    ]
  }
  if (useCase === 'cna') {
    const productView: ChangeGroup = {
      screen: 'Product view',
      items: [
        'Review opens the product view on the first unavailable customization (scrolls there smoothly).',
        'Picking an option scrolls on to the next missing one; the button says “Next” and shows the missing section in critical if it is empty.',
        'The footer shows a progress bar with an “X selections missing” tag, which becomes “All good” with a tick when done.',
      ],
    }
    const checkout = 'Go to checkout is enabled while customizations are pending: it opens a sheet “Update your customisations” with a Back to cart button, which scrolls the cart back to the top.'
    if (option === 'explorations-1') {
      return [
        {
          screen: 'Cart',
          items: [
            'Critical banner “Update your customisations” instead of the yellow “Missing selections”.',
            'Each affected product shows how many customizations are affected (“Customisations: 2”) with a warning icon, and has an Update button.',
            'Products to review stay on top of the cart; a reviewed one moves after the last pending one with an animation and shows a green “Reviewed” line with a tick under its customizations.',
            'When the last one is reviewed, the banner collapses and the snackbar “All customizations reviewed” appears; if the last ones are solved by removing the products, it says “All products are available”.',
            checkout,
          ],
        },
        productView,
      ]
    }
    return [
      {
        screen: 'Cart',
        items: [
          'A critical section with a carousel at the top of the cart replaces the banner; each card shows “Customisations: N” with a warning icon and an Update button, and pagination dots sit below the cards.',
          'A reviewed product leaves the section and fades into the list below with a green “Reviewed” line; the last one collapses the section and shows the snackbar “All customizations reviewed” (“All products are available” if they were removed instead).',
          checkout,
        ],
      },
      productView,
    ]
  }
  const many = manyPnas
    ? [
        'A “Similar stores” carousel appears before “You might also like”.',
        'When every product is unavailable the banner reads “Your items are not available” / “Replace them or browse similar stores”.',
        'Go to checkout stays enabled when every product is unavailable: it opens a sheet “All items are not available” (“Replace them to continue.”) with a Review items button.',
      ]
    : []
  const checkout = 'Go to checkout with unavailable products opens a sheet “You still have unavailable items” (“Go back to replace them, or checkout now—you won’t be charged for them.”) with Continue to checkout and Back to cart (back to the top of the cart).'
  const replacement: ChangeGroup = {
    screen: 'Replacement sheet',
    items: [
      'Replace opens the sheet, titled “Choose a replacement”, with the unavailable product in its header; it opens expanded with a 40px gap on top.',
      'After a replacement the snackbar offers Undo, which restores the cart. Once no unavailable product is left (replaced or removed) it says “All products are available”.',
    ],
  }
  if (option === 'explorations-1') {
    return [
      {
        screen: 'Cart',
        items: [
          'Unavailable products lead the cart list (no “Out of stock” section) with a “Not available” flag and a Replace button.',
          'The banner title is “Some items are not available” and explains: “Replace with similar items, or continue without being charged for them”.',
          'The banner goes away with the last unavailable product.',
          checkout,
          ...many,
        ],
      },
      replacement,
    ]
  }
  return [
    {
      screen: 'Cart',
      items: [
        'A critical section with a carousel at the top of the cart replaces the banner and the “Out of stock” section; each card has a Replace button.',
        'The section title is “Some items are not available” with the explanation “Replace with similar items, or continue without being charged for them”.',
        'Cards are flagged “Not available” (not “Out of stock”), and pagination dots sit below the cards.',
        checkout,
        ...many,
      ],
    },
    replacement,
  ]
}

/* Full screen (to test on a phone): the prototype fills the whole screen. Holding two fingers
   for 1 second leaves it. The touches that matter happen inside the iframes (the cart and the
   store / product views it opens, all same-origin), so the listeners go into each of them. */
const EXIT_HOLD_MS = 1000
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
  const liveRef = useRef<HTMLIFrameElement>(null)
  const sideRef = useRef<HTMLElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const [option, setOption] = useState<OptionId>('explorations-1')
  const [useCase, setUseCase] = useState<UseCaseId>('regular')
  const [manyPnas, setManyPnas] = useState(false)
  const [vertical, setVertical] = useState<'food' | 'qc'>('food') /* Food: Honest Greens, trash icon button on PNA / CNA products. QC (Quick Commerce): Supermercado DIA, 12 products, counter */
  const [scale, setScale] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [hint, setHint] = useState(false)
  const [qr, setQr] = useState<string | null>(null) /* data URL of the QR for this page, while its popover is open */

  const toggleQr = useCallback(() => {
    if (qr) return setQr(null)
    void QRCode.toDataURL(window.location.href, { margin: 1, width: 192 }).then(setQr)
  }, [qr])

  /* The use case drives both screens. */
  const post = useCallback((screen: UseCaseId) => {
    ;[frameRef, liveRef].forEach((r) =>
      r.current?.contentWindow?.postMessage({ type: 'goto-screen', screen }, window.location.origin),
    )
  }, [])

  const postOption = useCallback((next: OptionId) => {
    frameRef.current?.contentWindow?.postMessage(
      { type: 'goto-option', option: next },
      window.location.origin,
    )
  }, [])

  /* "All products not available" applies to both screens (Currently live included). */
  const postMany = useCallback((value: boolean) => {
    ;[frameRef, liveRef].forEach((r) =>
      r.current?.contentWindow?.postMessage({ type: 'set-many', value }, window.location.origin),
    )
  }, [])

  /* Food / QC applies to both screens (Currently live included). */
  const postVertical = useCallback((value: 'food' | 'qc') => {
    ;[frameRef, liveRef].forEach((r) =>
      r.current?.contentWindow?.postMessage({ type: 'set-vertical', value }, window.location.origin),
    )
  }, [])

  const reset = useCallback((screen: UseCaseId) => {
    ;[frameRef, liveRef].forEach((r) =>
      r.current?.contentWindow?.postMessage({ type: 'reset-screen', screen }, window.location.origin),
    )
  }, [])


  /* The product view opened (or closed) in the new iteration also opens (or closes) in Currently live. */
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return
      const d = e.data as { type?: string; id?: string; screen?: string } | null
      if (d?.type === 'pv-opened') {
        liveRef.current?.contentWindow?.postMessage(
          { type: 'open-product', id: d.id, screen: d.screen },
          window.location.origin,
        )
      } else if (d?.type === 'pv-closed') {
        liveRef.current?.contentWindow?.postMessage({ type: 'close-product' }, window.location.origin)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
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
      /* Wide: two devices side by side next to the sidebar, fitted to the height left. Narrow: stacked, one device
         wide, and the page scrolls, so the scale only depends on the width (it must not change while scrolling or
         when the mobile browser bars show and hide). */
      const wide = window.innerWidth > 900
      const availableHeight = wide
        ? window.innerHeight - slot.getBoundingClientRect().top - PAGE_BOTTOM_PADDING
        : Infinity
      const availableWidth = wide
        ? (window.innerWidth - 96 - SIDEBAR_WIDTH - 48 - DEVICES_GAP) / 2
        : window.innerWidth * MOBILE_DEVICE_WIDTH_RATIO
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

  const changesList = (
    <section className="page__changes" aria-label="Changes compared to Currently live">
      <h2 className="page__changes-title">
        Changes vs Currently live
      </h2>
      {changesFor(option, useCase, manyPnas).map((g) => (
        <div className="page__changes-group" key={g.screen}>
          <h3 className="page__changes-screen">{g.screen}</h3>
          <ul>
            {g.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )

  const versionSelect = (extra: string) => (
    <label className={`page__select page__select--version ${extra}`}>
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
  )

  return (
    <main className="page">
      <aside className="page__side" ref={sideRef}>
        <header className="page__header">
          <h1 className="page__title">Browse similar in Cart</h1>
          <p className="page__subtitle">Solving active PNA and CNA in the Cart</p>
        </header>
        <label className="page__select">
          <span>Use case</span>
          <select
            value={useCase}
            onChange={(e) => {
              const next = e.target.value as UseCaseId
              setUseCase(next)
              post(next)
              reset(next) /* changing the use case starts it from scratch, in both screens */
            }}
          >
            {USE_CASES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        {useCase === 'pna' && (
          <label className="page__check">
            <input
              type="checkbox"
              checked={manyPnas}
              onChange={(e) => {
                setManyPnas(e.target.checked)
                postMany(e.target.checked)
              }}
            />
            All products not available
          </label>
        )}
        <div className="page__select">
          <span id="vertical-label">Food/QC</span>
          <div className="page__toggle" role="group" aria-labelledby="vertical-label">
            {(['food', 'qc'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={vertical === v ? 'page__toggle-btn is-on' : 'page__toggle-btn'}
                aria-pressed={vertical === v}
                onClick={() => {
                  setVertical(v)
                  postVertical(v)
                }}
              >
                {v === 'food' ? 'Food' : 'QC'}
              </button>
            ))}
          </div>
        </div>
        <div className="page__actions">
          <button type="button" className="page__reset" onClick={() => reset(useCase)}>
            Reset
          </button>
        </div>
        <div className="page__changes-side">{changesList}</div>
        {versionSelect('page__select--side')}
      </aside>
      <div className="devices">
        <div className="device-col">
          <p className="device-col__label">{OPTIONS.find((o) => o.id === option)?.label}</p>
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
                title="Cart prototype, new iteration"
                src={PROTOTYPE_URL}
                onLoad={() => {
                  postOption(option)
                  postMany(manyPnas)
                  postVertical(vertical)
                  post(useCase)
                }}
              />
            </div>
            {fullscreen && hint && <div className="fs-hint">Hold two fingers for 1 second to exit</div>}
          </div>
        </div>
        <div className="device-col" hidden={fullscreen}>
          <p className="device-col__label">{LIVE_LABEL}</p>
          <div
            className="device-slot"
            style={{ width: DEVICE_WIDTH * scale, height: DEVICE_HEIGHT * scale }}
          >
            <div
              className="device"
              style={{ width: DEVICE_WIDTH, height: DEVICE_HEIGHT, transform: `scale(${scale})` }}
            >
              <iframe
                ref={liveRef}
                className="device__screen"
                title="Cart prototype, Currently live"
                src={PROTOTYPE_URL}
                onLoad={() => {
                  liveRef.current?.contentWindow?.postMessage(
                    { type: 'goto-option', option: 'live' },
                    window.location.origin,
                  )
                  postMany(manyPnas)
                  postVertical(vertical)
                  post(useCase)
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {!fullscreen && (
        <div className="page__floating">
          {qr && (
            <div className="page__qr" role="dialog" aria-label="Open on your phone">
              <img src={qr} width={192} height={192} alt="QR code of this page" />
              <p>Scan to open this page on your phone</p>
            </div>
          )}
          <button
            type="button"
            className="page__fab page__fab--qr"
            onClick={toggleQr}
            aria-label="Open on your phone (QR code)"
            aria-expanded={!!qr}
            title="Open on your phone"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="3.5" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.6" />
              <rect x="13.5" y="3.5" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.6" />
              <rect x="3.5" y="13.5" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.6" />
              <path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM18 14h2.5M14 18v2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="page__fab page__fab--fs"
            onClick={enterFullscreen}
            aria-label="Full screen"
            title="Full screen"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="7" y="2.5" width="10" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10.5 18.5h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="page__fab-label">Full screen</span>
          </button>
        </div>
      )}

      <div className="page__changes-below">{changesList}</div>
      {versionSelect('page__select--bottom')}
    </main>
  )
}
