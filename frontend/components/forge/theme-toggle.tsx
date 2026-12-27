'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'

type Theme = 'light' | 'dark'

type ShardBurst = {
  cx: number
  cy: number
  mode: 'vt' | 'live'
}

type ViewTransitionLike = {
  ready: Promise<void>
  finished: Promise<void>
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionLike
}

const STORAGE_KEY = 'forge-theme'
const SHARD_COUNT = 10
const BULB_CENTER_X = 12
const BULB_CENTER_Y = 23

const CRACK_RESET_MS = 4000
const CRACK_FADE_MS = 300
const CRACK_ANIM_MS = 220
const CRACK_ANNOUNCEMENT = 'Bulb cracked. Click again to switch to dark theme.'

const CRACK_PATHS = [
  'M12.6 21.5 L13.8 19.2 L15.2 17 L15.6 15.6',
  'M12.6 21.5 L10.8 20.4 L9.2 19.4 L6.8 18.8',
  'M12.6 21.5 L12.2 23.6 L11.2 25.6 L9.8 28.8',
  'M12.6 21.5 L14.2 22.8 L15.8 24.6 L17.6 26.8',
]

const SHAKE_KEYFRAMES = [
  { transform: 'translateX(0px)' },
  { transform: 'translateX(-2px)', offset: 0.25 },
  { transform: 'translateX(2px)', offset: 0.6 },
  { transform: 'translateX(0px)' },
]

const SHARDS = Array.from({ length: SHARD_COUNT }, (_, i) => {
  const angle = (i / SHARD_COUNT) * Math.PI * 2 - Math.PI / 2 + (i % 2 === 0 ? -0.2 : 0.24)
  const spread = 6 + (i % 3) * 2.4
  const dist = 24 + (i % 4) * 7
  return {
    ox: Math.cos(angle) * spread,
    oy: Math.sin(angle) * spread * 0.8,
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist * 0.5 + 12,
    spin: (i % 2 === 0 ? 1 : -1) * (150 + i * 24),
    delay: (i % 3) * 16,
    shape: i % 3,
  }
})

const SHARD_POINTS = ['0,2 6,0 7,5 2,7', '0,0 7,2 3,7', '1,0 7,1 5,7 0,5']

const REVEAL_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'
const SHARD_EASING = 'cubic-bezier(0.25, 0.6, 0.35, 1)'
const FLICKER_KEYFRAMES = { opacity: [0, 1, 0.15, 1, 0.45, 1] }

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
}

function revealRadius(cx: number, cy: number) {
  return Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy))
}

function animateReveal(cx: number, cy: number) {
  const radius = revealRadius(cx, cy)
  document.documentElement.animate(
    { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${radius}px at ${cx}px ${cy}px)`] },
    { duration: 560, easing: REVEAL_EASING, pseudoElement: '::view-transition-new(root)' }
  )
}

function fadeFallback() {
  document.documentElement.animate([{ opacity: 0.35 }, { opacity: 1 }], {
    duration: 500,
    easing: 'ease-out',
  })
}

function BulbSvg() {
  return (
    <svg viewBox="0 0 24 40" width="24" height="40" fill="none" aria-hidden="true" className="block">
      <line x1="12" y1="0" x2="12" y2="8" stroke="currentColor" strokeWidth="1" />
      <rect x="8.5" y="8" width="7" height="5" rx="1" fill="var(--muted)" />
      <line x1="9.5" y1="10.5" x2="14.5" y2="10.5" stroke="var(--rail)" strokeWidth="0.8" opacity="0.5" />
      <path
        className="tt-glass"
        d="M9.2 13C9.2 15.2 3.5 17.2 3.5 23.2C3.5 28.6 7.3 32.2 12 32.2C16.7 32.2 20.5 28.6 20.5 23.2C20.5 17.2 14.8 15.2 14.8 13Z"
        fill="color-mix(in srgb, var(--pending) 86%, white)"
        stroke="color-mix(in srgb, var(--pending) 72%, black)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 22.4L10.8 19.6L12 22.4L13.2 19.6L14.4 22.4"
        stroke="var(--panel)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.6 21.2C6.9 19.2 8.1 17.6 9.6 16.8"
        stroke="var(--panel)"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  )
}

function CapSvg() {
  return (
    <svg viewBox="0 0 24 40" width="24" height="40" fill="none" aria-hidden="true" className="tt-cap">
      <line x1="12" y1="0" x2="12" y2="8" stroke="currentColor" strokeWidth="1" />
      <rect x="8.5" y="8" width="7" height="5" rx="1" fill="var(--muted)" />
      <line x1="9.5" y1="10.5" x2="14.5" y2="10.5" stroke="var(--rail)" strokeWidth="0.8" opacity="0.5" />
    </svg>
  )
}

function StringSvg() {
  return (
    <svg viewBox="0 0 12 40" width="12" height="40" fill="none" aria-hidden="true" className="block">
      <line x1="6" y1="0" x2="6" y2="30" stroke="currentColor" strokeWidth="1" />
      <circle cx="6" cy="33" r="2.5" fill="var(--muted)" />
      <circle cx="5.2" cy="32.2" r="0.7" fill="var(--panel)" opacity="0.6" />
    </svg>
  )
}

export function ThemeToggle() {
  const rootRef = useRef<HTMLDivElement>(null)
  const bulbRef = useRef<HTMLButtonElement>(null)
  const stringRef = useRef<HTMLButtonElement>(null)
  const shardLayerRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const crackTimerRef = useRef<number | null>(null)
  const fadeTimerRef = useRef<number | null>(null)
  const crackAnimTimerRef = useRef<number | null>(null)
  const [burst, setBurst] = useState<ShardBurst | null>(null)
  const [cracked, setCracked] = useState(false)
  const [crackFading, setCrackFading] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  // Fallback path for browsers without View Transitions: shards animate in the live DOM.
  useEffect(() => {
    if (!burst || burst.mode !== 'live') return
    const layer = shardLayerRef.current
    if (!layer) return
    layer.querySelectorAll<HTMLElement>('[data-shard]').forEach((el, i) => {
      const s = SHARDS[i]
      el.animate(
        [
          { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
          {
            transform: `translate(${s.dx * 0.55}px, ${s.dy * 0.3}px) rotate(${s.spin * 0.35}deg)`,
            opacity: 1,
            offset: 0.3,
          },
          { transform: `translate(${s.dx}px, ${s.dy + 46}px) rotate(${s.spin}deg)`, opacity: 0 },
        ],
        { duration: 640, delay: 30 + s.delay, easing: SHARD_EASING, fill: 'both' }
      )
    })
    const timer = window.setTimeout(() => setBurst(null), 900)
    return () => window.clearTimeout(timer)
  }, [burst])

  useEffect(() => {
    return () => {
      if (crackTimerRef.current !== null) window.clearTimeout(crackTimerRef.current)
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current)
      if (crackAnimTimerRef.current !== null) window.clearTimeout(crackAnimTimerRef.current)
    }
  }, [])

  const clearCrackTimers = useCallback(() => {
    if (crackTimerRef.current !== null) {
      window.clearTimeout(crackTimerRef.current)
      crackTimerRef.current = null
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current)
      fadeTimerRef.current = null
    }
    if (crackAnimTimerRef.current !== null) {
      window.clearTimeout(crackAnimTimerRef.current)
      crackAnimTimerRef.current = null
    }
  }, [])

  const scheduleCrackReset = useCallback(() => {
    if (crackTimerRef.current !== null) window.clearTimeout(crackTimerRef.current)
    crackTimerRef.current = window.setTimeout(() => {
      crackTimerRef.current = null
      if (prefersReducedMotion()) {
        setCracked(false)
        setCrackFading(false)
        setAnnouncement('')
        return
      }
      busyRef.current = true
      setCrackFading(true)
      fadeTimerRef.current = window.setTimeout(() => {
        fadeTimerRef.current = null
        setCracked(false)
        setCrackFading(false)
        setAnnouncement('')
        busyRef.current = false
      }, CRACK_FADE_MS)
    }, CRACK_RESET_MS)
  }, [])

  const handleBulb = useCallback(() => {
    if (busyRef.current) return
    const root = rootRef.current
    if (!root) return

    if (!cracked) {
      setCracked(true)
      setCrackFading(false)
      setAnnouncement(CRACK_ANNOUNCEMENT)
      scheduleCrackReset()

      if (prefersReducedMotion()) return

      busyRef.current = true
      bulbRef.current?.animate(SHAKE_KEYFRAMES, { duration: 180, easing: 'ease-in-out' })
      crackAnimTimerRef.current = window.setTimeout(() => {
        crackAnimTimerRef.current = null
        busyRef.current = false
      }, CRACK_ANIM_MS)
      return
    }

    clearCrackTimers()
    const rect = root.getBoundingClientRect()
    const cx = rect.left + BULB_CENTER_X
    const cy = rect.top + BULB_CENTER_Y

    if (prefersReducedMotion()) {
      setCracked(false)
      setCrackFading(false)
      setAnnouncement('')
      applyTheme('dark')
      return
    }

    const doc = document as DocumentWithViewTransition
    if (typeof doc.startViewTransition !== 'function') {
      setCracked(false)
      setCrackFading(false)
      setAnnouncement('')
      setBurst({ cx, cy, mode: 'live' })
      applyTheme('dark')
      fadeFallback()
      return
    }

    busyRef.current = true
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setBurst({ cx, cy, mode: 'vt' })
        setCracked(false)
        setCrackFading(false)
        setAnnouncement('')
        applyTheme('dark')
      })
    })

    transition.ready
      .then(() => {
        animateReveal(cx, cy)
        document.documentElement.animate(
          { scale: [1, 1.35], opacity: [1, 0] },
          { duration: 180, easing: 'ease-out', fill: 'both', pseudoElement: '::view-transition-old(forge-bulb)' }
        )
        SHARDS.forEach((s, i) => {
          document.documentElement.animate(
            [
              { translate: '0px 0px', rotate: '0deg', opacity: 1 },
              {
                translate: `${s.dx * 0.55}px ${s.dy * 0.3}px`,
                rotate: `${s.spin * 0.35}deg`,
                opacity: 1,
                offset: 0.3,
              },
              { translate: `${s.dx}px ${s.dy + 46}px`, rotate: `${s.spin}deg`, opacity: 0 },
            ],
            {
              duration: 640,
              delay: 30 + s.delay,
              easing: SHARD_EASING,
              fill: 'both',
              pseudoElement: `::view-transition-new(forge-shard-${i})`,
            }
          )
        })
      })
      .catch(() => {})

    const cleanup = () => {
      busyRef.current = false
      setBurst(null)
    }
    transition.finished.then(cleanup, cleanup)
  }, [cracked, clearCrackTimers, scheduleCrackReset])

  const handleString = useCallback(() => {
    if (busyRef.current) return
    const root = rootRef.current
    const str = stringRef.current
    if (!root || !str) return
    const rect = root.getBoundingClientRect()
    const cx = rect.left + BULB_CENTER_X
    const cy = rect.top + BULB_CENTER_Y

    if (prefersReducedMotion()) {
      applyTheme('light')
      return
    }

    busyRef.current = true
    str.animate(
      [
        { transform: 'translateY(0px)' },
        { transform: 'translateY(12px)', offset: 0.55 },
        { transform: 'translateY(0px)' },
      ],
      { duration: 300, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' }
    )

    window.setTimeout(() => {
      const doc = document as DocumentWithViewTransition
      if (typeof doc.startViewTransition !== 'function') {
        applyTheme('light')
        fadeFallback()
        bulbRef.current?.animate(FLICKER_KEYFRAMES, { duration: 520, easing: 'linear' })
        busyRef.current = false
        return
      }

      const transition = doc.startViewTransition(() => {
        flushSync(() => applyTheme('light'))
      })

      transition.ready
        .then(() => {
          animateReveal(cx, cy)
          document.documentElement.animate(FLICKER_KEYFRAMES, {
            duration: 520,
            easing: 'linear',
            pseudoElement: '::view-transition-new(forge-bulb)',
          })
          document.documentElement.animate(
            { translate: ['0px 0px', '0px -10px'], opacity: [1, 0] },
            { duration: 220, easing: 'ease-out', fill: 'both', pseudoElement: '::view-transition-old(forge-string)' }
          )
        })
        .catch(() => {})

      const cleanup = () => {
        busyRef.current = false
      }
      transition.finished.then(cleanup, cleanup)
    }, 150)
  }, [])

  const shardLayer = burst
    ? createPortal(
        <div ref={shardLayerRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
          {SHARDS.map((s, i) => (
            <span
              key={i}
              data-shard
              className="absolute block size-[7px]"
              style={{
                left: burst.cx + s.ox - 3.5,
                top: burst.cy + s.oy - 3.5,
                viewTransitionName: burst.mode === 'vt' ? `forge-shard-${i}` : undefined,
              }}
            >
              <svg viewBox="0 0 7 7" width="7" height="7" className="block">
                <polygon points={SHARD_POINTS[s.shape]} fill="color-mix(in srgb, var(--pending) 82%, white)" />
              </svg>
            </span>
          ))}
        </div>,
        document.body
      )
    : null

  return (
    <div ref={rootRef} className="tt-root">
      <CapSvg />
      <button
        ref={bulbRef}
        type="button"
        className="tt-bulb"
        data-cracked={cracked ? 'true' : 'false'}
        aria-label={
          cracked ? 'Click again to switch to dark theme.' : 'Crack the bulb. Click twice to switch to dark theme.'
        }
        style={{ viewTransitionName: 'forge-bulb' }}
        onClick={handleBulb}
      >
        <BulbSvg />
        {cracked ? (
          <svg
            viewBox="0 0 24 40"
            width="24"
            height="40"
            fill="none"
            aria-hidden="true"
            className="tt-cracks"
            data-fading={crackFading ? 'true' : 'false'}
          >
            {CRACK_PATHS.map((d) => (
              <path key={d} d={d} pathLength={1} className="tt-crack" />
            ))}
          </svg>
        ) : null}
      </button>
      <button
        ref={stringRef}
        type="button"
        className="tt-string"
        aria-label="Switch to light theme"
        style={{ viewTransitionName: 'forge-string' }}
        onClick={handleString}
      >
        <StringSvg />
      </button>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      {shardLayer}
    </div>
  )
}
