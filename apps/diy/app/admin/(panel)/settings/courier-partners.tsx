"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  createCourierPartner,
  deleteCourierPartner,
  updateCourierPartner,
} from "./actions"

export interface AdminCourier {
  id: string
  name: string
  isActive: boolean
  sortOrder: number
}

export function CourierPartnersPanel({
  couriers,
}: {
  couriers: AdminCourier[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [newName, setNewName] = useState("")
  const [newSort, setNewSort] = useState("0")
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<AdminCourier | null>(null)

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault()
    setFieldError(null)
    setListError(null)
    startTransition(async () => {
      const result = await createCourierPartner({
        name: newName,
        sortOrder: Number(newSort || 0),
      })
      if (!result.ok) {
        setFieldError(
          result.fieldErrors?.name ?? result.error ?? "Could not add courier.",
        )
        return
      }
      setNewName("")
      setNewSort("0")
      router.refresh()
    })
  }

  const handleToggle = (courier: AdminCourier) => {
    setListError(null)
    startTransition(async () => {
      const result = await updateCourierPartner(courier.id, {
        name: courier.name,
        isActive: !courier.isActive,
        sortOrder: courier.sortOrder,
      })
      if (!result.ok) {
        setListError(result.error ?? "Could not update courier.")
        return
      }
      router.refresh()
    })
  }

  const confirmDelete = () => {
    if (!toDelete) return
    setListError(null)
    startTransition(async () => {
      const result = await deleteCourierPartner(toDelete.id)
      if (!result.ok) {
        setListError(result.error ?? "Could not delete courier.")
      } else {
        setToDelete(null)
        router.refresh()
      }
    })
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold">Courier partners</h2>
        <p className="text-sm text-muted-foreground">
          Active partners appear in the delivery form on quote requests and on
          order dispatch.
        </p>
      </div>

      {listError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{listError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleCreate} className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1 space-y-1.5">
          <Label htmlFor="courier-name">Courier name</Label>
          <Input
            id="courier-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. G4S, Wells Fargo, Super Metro"
            disabled={isPending}
          />
        </div>
        <div className="w-28 space-y-1.5">
          <Label htmlFor="courier-sort">Sort</Label>
          <Input
            id="courier-sort"
            type="number"
            min={0}
            value={newSort}
            onChange={(e) => setNewSort(e.target.value)}
            disabled={isPending}
          />
        </div>
        <Button type="submit" disabled={isPending || !newName.trim()}>
          {isPending ? "Adding…" : "Add courier"}
        </Button>
      </form>

      {fieldError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{fieldError}</AlertDescription>
        </Alert>
      ) : null}

      {couriers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No courier partners yet. Add one above.
        </p>
      ) : (
        <ul className="divide-y">
          {couriers.map((courier) => (
            <li
              key={courier.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-medium">{courier.name}</span>
                <Badge variant={courier.isActive ? "success" : "neutral"}>
                  {courier.isActive ? "Active" : "Inactive"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  order {courier.sortOrder}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleToggle(courier)}
                >
                  {courier.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${courier.name}`}
                  disabled={isPending}
                  onClick={() => setToDelete(courier)}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Existing orders keep their stored courier name. New quote requests
              will no longer offer this partner.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isPending}>
              {isPending ? "Deleting…" : "Delete courier"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
