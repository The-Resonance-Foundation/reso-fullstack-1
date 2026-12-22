import { Toaster as Sonner } from "sonner"

export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="top-center"
      richColors
      closeButton
      toastOptions={{ style: { fontFamily: "inherit", borderRadius: 16 } }}
    />
  )
}
