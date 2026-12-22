import { Toaster as Sonner } from "sonner"

export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="top-center"
      // Clear of the page header.
      offset={{ top: 80, right: 24 }}
      mobileOffset={{ top: 76 }}
      richColors
      closeButton
      toastOptions={{
        style: { fontFamily: "var(--font-poppins), sans-serif", borderRadius: 16 },
        actionButtonStyle: {
          height: 32,
          padding: "0 14px",
          borderRadius: 999,
          background: "var(--primary)",
          color: "var(--primary-foreground)",
        },
      }}
    />
  )
}
