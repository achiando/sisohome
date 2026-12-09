"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export interface HeroSlide {
  eyebrow: string
  heading: string
  body: string
  cta: {
    href: string
    label: string
    external?: boolean
  }
}

const AUTO_ADVANCE_MS = 6000

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeToReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

function getReducedMotionServerSnapshot() {
  return false
}

interface HeroCarouselProps {
  slides: HeroSlide[]
}

export function HeroCarousel({ slides }: HeroCarouselProps) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  )
  const sectionRef = useRef<HTMLElement>(null)

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % slides.length) + slides.length) % slides.length)
    },
    [slides.length],
  )

  useEffect(() => {
    if (reduceMotion || paused || slides.length <= 1) return
    const id = window.setTimeout(() => {
      setIndex((i) => (i + 1) % slides.length)
    }, AUTO_ADVANCE_MS)
    return () => window.clearTimeout(id)
  }, [index, paused, reduceMotion, slides.length])

  const first = slides[0]
  if (!first) return null

  const slide = slides[index] ?? first
  const showControls = slides.length > 1

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Abilahome Electronics highlights"
      aria-live="off"
      className="relative overflow-hidden rounded-2xl bg-brand text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="flex min-h-[300px] flex-col justify-center gap-3 px-5 pt-6 pb-14 sm:min-h-[340px] sm:gap-4 sm:px-7 sm:pt-8 sm:pb-16 lg:min-h-[380px] lg:px-10 lg:pt-10">
        <div
          key={index}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${slides.length}`}
          className="flex max-w-2xl flex-col gap-3 sm:gap-4"
        >
          <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.06em] text-cta uppercase">
            {slide.eyebrow}
          </p>
          <h1 className="font-heading text-2xl leading-[1.15] font-bold sm:text-3xl lg:text-4xl">
            {slide.heading}
          </h1>
          <p className="text-sm leading-snug text-brand-soft sm:text-base lg:text-lg">
            {slide.body}
          </p>
          {slide.cta.external ? (
            <a
              href={slide.cta.href}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto sm:self-start"
            >
              <Button
                variant="primary"
                size="lg"
                className="w-full rounded-[10px] font-semibold sm:w-auto"
              >
                {slide.cta.label}
              </Button>
            </a>
          ) : (
            <Link
              href={slide.cta.href}
              className="w-full sm:w-auto sm:self-start"
            >
              <Button
                variant="primary"
                size="lg"
                className="w-full rounded-[10px] font-semibold sm:w-auto"
              >
                {slide.cta.label}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {showControls && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-5 pb-3 sm:px-7 lg:px-10">
          <div className="flex items-center gap-1">
            {slides.map((s, i) => (
              <button
                key={s.heading}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => goTo(i)}
                className="flex h-11 w-7 items-center justify-center rounded-lg"
              >
                <span
                  className={cn(
                    "block h-2 w-2 rounded-full transition-colors",
                    i === index ? "bg-cta" : "bg-white/40 hover:bg-white/70",
                  )}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => goTo(index - 1)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => goTo(index + 1)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
