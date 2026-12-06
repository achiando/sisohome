"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"
import { COOKIE_POLICY_VERSION } from "@/lib/consent-versions"

const STORAGE_KEY = "tijwa_diy_cookie_consent"
const OPEN_EVENT = "tijwa:diy-cookie-settings"

interface StoredDecision {
  version: string
  essential: true
  preferences: boolean
  analytics: boolean
}

function readStored(): StoredDecision | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredDecision>
    if (parsed.version !== COOKIE_POLICY_VERSION) return null
    return {
      version: COOKIE_POLICY_VERSION,
      essential: true,
      preferences: parsed.preferences === true,
      analytics: parsed.analytics === true,
    }
  } catch {
    return null
  }
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false)
  const [preferences, setPreferences] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!readStored()) setVisible(true)

    const onOpen = () => {
      const stored = readStored()
      setPreferences(stored?.preferences ?? false)
      setAnalytics(stored?.analytics ?? false)
      setError(null)
      setVisible(true)
    }
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])

  const save = async (next: { preferences: boolean; analytics: boolean }) => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      const response = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          essential: true,
          preferences: next.preferences,
          analytics: next.analytics,
          policyVersion: COOKIE_POLICY_VERSION,
        }),
      })
      if (!response.ok) {
        throw new Error("request failed")
      }
      const stored: StoredDecision = {
        version: COOKIE_POLICY_VERSION,
        essential: true,
        preferences: next.preferences,
        analytics: next.analytics,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
      setVisible(false)
    } catch {
      setError("Could not save your preferences — please try again.")
    } finally {
      setSaving(false)
    }
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-50 md:bottom-0"
    >
      <div className="mx-auto max-w-[1200px] px-4 pb-4 sm:px-6">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-lg sm:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold">
                We use cookies to run this site
              </p>
              <p className="text-sm text-muted-foreground">
                Essential cookies keep the site working. Preferences remember
                choices like dark mode. Analytics are off by default — we only
                turn them on if you allow it.{" "}
                <Link
                  href="/cookies"
                  className="font-medium text-brand underline underline-offset-2"
                >
                  Cookie policy
                </Link>
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2 md:w-auto">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="min-h-11 rounded-[10px] font-semibold"
                  loading={saving}
                  disabled={saving}
                  onClick={() => save({ preferences, analytics })}
                >
                  {saving ? "Saving…" : "Accept selected"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="min-h-11 rounded-[10px] font-semibold"
                  disabled={saving}
                  onClick={() => save({ preferences: false, analytics: false })}
                >
                  Essential only
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Checkbox
                id="cookie-essential"
                checked
                disabled
                aria-describedby="cookie-essential-desc"
              />
              <div>
                <Label htmlFor="cookie-essential" className="cursor-default">
                  Essential
                </Label>
                <p
                  id="cookie-essential-desc"
                  className="text-xs text-muted-foreground"
                >
                  Session and security — always on
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Checkbox
                id="cookie-preferences"
                checked={preferences}
                onCheckedChange={(checked) => setPreferences(checked === true)}
                aria-describedby="cookie-preferences-desc"
              />
              <div>
                <Label htmlFor="cookie-preferences" className="cursor-pointer">
                  Preferences
                </Label>
                <p
                  id="cookie-preferences-desc"
                  className="text-xs text-muted-foreground"
                >
                  Remembers choices like dark mode
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Checkbox
                id="cookie-analytics"
                checked={analytics}
                onCheckedChange={(checked) => setAnalytics(checked === true)}
                aria-describedby="cookie-analytics-desc"
              />
              <div>
                <Label htmlFor="cookie-analytics" className="cursor-pointer">
                  Analytics
                </Label>
                <p
                  id="cookie-analytics-desc"
                  className="text-xs text-muted-foreground"
                >
                  Usage statistics — off unless you allow
                </p>
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-3 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
