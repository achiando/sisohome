import type { Metadata } from "next"

// Defense-in-depth: robots.txt already disallows /admin (so Google usually
// never reads this), but the meta tag keeps auth pages out of the index if
// the disallow ever changes or a login URL is linked externally.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function AdminAuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/50 px-4 py-12">
      <div className="w-full max-w-sm">{children}</div>
    </div>
  )
}
