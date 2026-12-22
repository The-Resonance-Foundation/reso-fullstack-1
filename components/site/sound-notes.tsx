"use client"

import { useEffect } from "react"
import { ResonanceAudio, SOUND_EVENT } from "@/components/site/resonance-audio"

// The hero maps a tap's horizontal position
// to a pitch, and each main nav item has its own.
const TAP_SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25]
const HOVER_SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33]

/** Tap-to-play hero, nav hover notes and button clicks. Muted by the header toggle. */
export function SoundNotes() {
  useEffect(() => {
    const audio = new ResonanceAudio()

    const onPointerDown = (e: PointerEvent) => {
      audio.init()
      const target = e.target as HTMLElement
      const hero = target.closest<HTMLElement>("#top")
      if (!hero || target.closest("a,button")) return
      const rect = hero.getBoundingClientRect()
      const x = e.clientX - rect.left
      const note = Math.min(TAP_SCALE.length - 1, Math.floor((x / rect.width) * TAP_SCALE.length))
      audio.plink(TAP_SCALE[note])

      const ripple = document.createElement("span")
      ripple.className = "rf-ripple"
      ripple.style.left = `${x}px`
      ripple.style.top = `${e.clientY - rect.top}px`
      hero.append(ripple)
      setTimeout(() => ripple.remove(), 800)
    }
    const onMouseOver = (e: MouseEvent) => {
      const item = (e.target as HTMLElement).closest(".rf-nav-link")
      if (!item || item.contains(e.relatedTarget as Node | null)) return
      const index = Array.from(document.querySelectorAll(".rf-nav-link")).indexOf(item)
      audio.plink(HOVER_SCALE[index % HOVER_SCALE.length], 0.22, 1.1)
    }
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest(".rf-btn,.rf-nav-link")) audio.click()
    }
    const onSound = (e: Event) => {
      audio.setMuted((e as CustomEvent<{ muted: boolean }>).detail.muted)
    }

    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("mouseover", onMouseOver)
    document.addEventListener("click", onClick, true)
    window.addEventListener(SOUND_EVENT, onSound)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("mouseover", onMouseOver)
      document.removeEventListener("click", onClick, true)
      window.removeEventListener(SOUND_EVENT, onSound)
    }
  }, [])

  return null
}
