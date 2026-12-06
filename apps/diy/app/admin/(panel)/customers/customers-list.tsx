"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Users } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { ResponsiveDataListing } from "@workspace/ui/components/shared"
import { formatKsh } from "@/lib/money"

export interface AdminCustomer {
  phoneKey: string
  phone: string
  whatsapp: string
  name: string
  orderCount: number
  totalCents: number
  lastOrderAt: Date
  latestOrderId: string
  latestReference: string
  latestStatus: string
  latestStatusLabel: string
}

function statusVariant(
  status: string,
): "neutral" | "success" | "warning" | "error" | "info" {
  if (status === "COMPLETED" || status === "PAID") return "success"
  if (status === "NEW" || status === "QUOTED") return "info"
  if (status === "AWAITING_PAYMENT" || status === "DISPATCHED") return "warning"
  return "neutral"
}

export function CustomersList({ customers }: { customers: AdminCustomer[] }) {
  const router = useRouter()
  const [search, setSearch] = useState("")

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return customers
    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(query) ||
        customer.phone.includes(query) ||
        customer.phoneKey.includes(query) ||
        customer.latestReference.toLowerCase().includes(query),
    )
  }, [customers, search])

  const columns = [
    {
      header: "Customer",
      cell: (customer: AdminCustomer) => (
        <div className="min-w-0">
          <Link
            href={`/admin/customers/${encodeURIComponent(customer.phoneKey)}`}
            className="font-medium text-foreground transition-colors hover:text-brand"
          >
            {customer.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground">{customer.phone}</p>
        </div>
      ),
    },
    {
      header: "Orders",
      cell: (customer: AdminCustomer) => (
        <span className="font-medium tabular-nums">{customer.orderCount}</span>
      ),
    },
    {
      header: "Total quoted",
      cell: (customer: AdminCustomer) => (
        <span className="font-medium tabular-nums">
          {formatKsh(customer.totalCents)}
        </span>
      ),
    },
    {
      header: "Last order",
      cell: (customer: AdminCustomer) => (
        <div className="min-w-0">
          <p className="text-sm">
            {customer.lastOrderAt.toLocaleDateString("en-KE")}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {customer.latestReference}
          </p>
        </div>
      ),
    },
    {
      header: "Latest status",
      cell: (customer: AdminCustomer) => (
        <Badge variant={statusVariant(customer.latestStatus)}>
          {customer.latestStatusLabel}
        </Badge>
      ),
    },
    {
      header: "Actions",
      cell: (customer: AdminCustomer) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            aria-label={`View ${customer.name}`}
          >
            <Link
              href={`/admin/customers/${encodeURIComponent(customer.phoneKey)}`}
            >
              View
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            aria-label={`Message ${customer.name} on WhatsApp`}
          >
            <a
              href={`https://wa.me/${customer.whatsapp}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          </Button>
        </div>
      ),
      className: "text-right",
      headerClassName: "text-right",
    },
  ]

  return (
    <ResponsiveDataListing
      title="Customers"
      description={`${customers.length} ${
        customers.length === 1 ? "customer" : "customers"
      } derived from quote requests`}
      items={visible}
      columns={columns}
      rowKey={(customer) => customer.phoneKey}
      loading={false}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search name or phone..."
      cardMapper={{
        id: (customer) => customer.phoneKey,
        title: (customer) => customer.name,
        subtitle: (customer) => customer.phone,
        image: () => null,
        fallbackIcon: () => <Users className="h-8 w-8 text-muted-foreground" />,
        statusBadge: (customer) => (
          <Badge variant={statusVariant(customer.latestStatus)}>
            {customer.latestStatusLabel}
          </Badge>
        ),
        description: (customer) =>
          `${customer.orderCount} order${
            customer.orderCount !== 1 ? "s" : ""
          } · ${formatKsh(customer.totalCents)}`,
        actions: (customer) => [
          {
            label: "View",
            icon: Users,
            variant: "outline",
            onClick: () =>
              router.push(
                `/admin/customers/${encodeURIComponent(customer.phoneKey)}`,
              ),
          },
        ],
      }}
      emptyState={{
        icon: Users,
        title: customers.length === 0 ? "No customers yet" : "No customers found",
        description:
          customers.length === 0
            ? "Customers appear once someone submits a quote request."
            : "Try a different name or phone number.",
      }}
    />
  )
}
