"use client"

import { useSyncExternalStore } from "react"
import { Volume2, VolumeX } from "lucide-react"
import { readMuted, SOUND_EVENT, storeMuted } from "@/components/site/resonance-audio"

function subscribeMuted(onChange: () => void) {
  window.addEventListener(SOUND_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(SOUND_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, readMuted, () => false)
  const Icon = muted ? VolumeX : Volume2
  return (
    <button
      type="button"
      className="rf-sound"
      onClick={() => {
        storeMuted(!muted)
        window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: { muted: !muted } }))
      }}
    >
      <Icon size={16} aria-hidden /> {muted ? "Sound off" : "Sound on"}
    </button>
  )
}
