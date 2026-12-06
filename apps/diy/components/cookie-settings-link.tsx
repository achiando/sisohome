"use client"

/** Dispatches the event the cookie banner listens for to reopen itself. */
export function CookieSettingsLink({
  className,
}: {
  className?: string
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        window.dispatchEvent(new CustomEvent("tijwa:diy-cookie-settings"))
      }}
    >
      Cookie settings
    </button>
  )
}
