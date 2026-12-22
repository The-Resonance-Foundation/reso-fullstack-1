import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function imagePath(filename: string) {
  return `/images/${filename}`
}

/** "Jane Q. Doe" → "JD" for avatar fallbacks. */
export function initials(name: string | null | undefined, fallback = "M"): string {
  if (!name?.trim()) return fallback
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : ""
  return (first + last).toUpperCase() || fallback
}
