"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

interface ApiFailure {
  success: false
  error?: string
  fieldErrors?: Record<string, string>
}

interface DeleteSuccess {
  success: true
  deleted: number
  message: string
}

export function DataRequestForm() {
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [busy, setBusy] = useState<"download" | "delete" | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const runRequest = async (action: "download" | "delete") => {
    if (busy) return

    setFieldErrors({})
    setError(null)
    setNotice(null)

    if (phone.replace(/\D/g, "").length < 9) {
      setFieldErrors({ phone: "Enter the phone number used on your quote." })
      return
    }

    if (action === "delete") {
      const confirmed = window.confirm(
        "Permanently delete your quote records? This cannot be undone.",
      )
      if (!confirmed) return
    }

    setBusy(action)
    try {
      const response = await fetch("/api/data-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          phone: phone.trim(),
          email: email.trim() || undefined,
          name: name.trim() || undefined,
        }),
      })

      if (action === "download" && response.ok) {
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement("a")
        anchor.href = url
        anchor.download = "abilahome-data-export.json"
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        URL.revokeObjectURL(url)
        setNotice("Your data was downloaded as a JSON file.")
        return
      }

      const data = (await response.json().catch(() => null)) as
        | DeleteSuccess
        | ApiFailure
        | null

      if (!response.ok || !data || data.success !== true) {
        const failure = data as ApiFailure | null
        setFieldErrors(failure?.fieldErrors ?? {})
        setError(failure?.error || "Request failed — please try again.")
        return
      }

      if (action === "delete") {
        setNotice(data.message)
        setPhone("")
        setEmail("")
        setName("")
      }
    } catch {
      setError("Network error — please try again.")
    } finally {
      setBusy(null)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runRequest("download")
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
      noValidate
    >
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="data-phone">Phone number on your quote</Label>
        <Input
          id="data-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          inputMode="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          state={fieldErrors.phone ? "error" : "default"}
          aria-invalid={Boolean(fieldErrors.phone)}
          placeholder="+254 7__ ___ ___"
        />
        {fieldErrors.phone && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.phone}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="data-email">
          Email on the quote (if you gave one)
        </Label>
        <Input
          id="data-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          state={fieldErrors.email ? "error" : "default"}
          aria-invalid={Boolean(fieldErrors.email)}
          placeholder="you@example.com"
        />
        <p className="text-xs text-muted-foreground">
          Required when your quote included an email — it stops someone else
          deleting your records with only a phone number.
        </p>
        {fieldErrors.email && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="data-name">Name on the quote (optional check)</Label>
        <Input
          id="data-name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Exact name as submitted"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="flex-1"
          loading={busy === "download"}
          disabled={busy !== null}
        >
          {busy === "download" ? "Preparing…" : "Download my data"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="flex-1"
          loading={busy === "delete"}
          disabled={busy !== null}
          onClick={() => void runRequest("delete")}
        >
          {busy === "delete" ? "Deleting…" : "Delete my data"}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        We match on phone (+ email when your quote had one). Download returns a
        JSON file of your quote requests and consent records. Delete removes
        them permanently. Questions?{" "}
        <Link
          href="/privacy"
          className="font-medium text-brand underline underline-offset-2"
        >
          Privacy policy
        </Link>
      </p>
    </form>
  )
}
