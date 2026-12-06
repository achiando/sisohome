import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { MessageCircle } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { prisma } from "@/lib/db"
import { formatKsh, VAT_RATE } from "@/lib/money"
import { isOrgQuoteFor, type QuoteOrderDetails, type QuoteOrderItemLine } from "@/lib/quote-order"
import { quoteStatusLabel } from "@/lib/quote-order-status"
import {
  isOrderDocumentAllowed,
  type OrderDocumentKind,
} from "@/lib/order-documents"
import { OrderOpsPanel } from "./order-ops"
import { PackingPanel } from "./packing-panel"
import { PaymentPanel } from "./payment-panel"
import { QuoteOrderStatusStepper } from "./status-control"

export const metadata: Metadata = {
  title: "Order - Abilahome Electronics Admin",
}

interface QuoteOrderDetailPageProps {
  params: Promise<{ id: string }>
}

function parseItems(raw: unknown): QuoteOrderItemLine[] {
  if (!Array.isArray(raw)) return []
  return raw as QuoteOrderItemLine[]
}

function parseDetails(raw: unknown): QuoteOrderDetails | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  return raw as QuoteOrderDetails
}

function quoteForLabel(value: string | undefined): string {
  if (value === "company") return "Company"
  if (value === "institution") return "Institution"
  return "Individual"
}

export default async function QuoteOrderDetailPage({
  params,
}: QuoteOrderDetailPageProps) {
  const { id } = await params

  const [order, partners] = await Promise.all([
    prisma.diyQuoteOrder.findUnique({ where: { id } }),
    prisma.diyCourierPartner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ])
  if (!order) notFound()

  const items = parseItems(order.items)
  const details = parseDetails(order.details)
  const isOrg = details ? isOrgQuoteFor(details.quoteFor) : false

  const whatsappHref = `https://wa.me/${order.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hello ${order.name}, regarding your quote ${order.reference} from Abilahome Electronics…`,
  )}`

  const docMeta: {
    kind: OrderDocumentKind
    label: string
    allowed: boolean
    state: string
    hint: string
  }[] = [
    {
      kind: "quotation",
      label: "Quotation",
      allowed: isOrderDocumentAllowed("quotation", order),
      state: "Ready",
      hint: "Print / PDF · share on WhatsApp",
    },
    {
      kind: "invoice",
      label: "Tax invoice",
      allowed: isOrderDocumentAllowed("invoice", order),
      state: order.paidAt ? "Paid" : "Amount due",
      hint: "No eTIMS number is invented by this system",
    },
    {
      kind: "receipt",
      label: "Payment receipt",
      allowed: isOrderDocumentAllowed("receipt", order),
      state: order.paidAt ? "Ready" : "After payment",
      hint: order.paidAt
        ? `Mode: ${order.paymentMode ?? "not recorded"}${order.paymentCode ? ` · ${order.paymentCode}` : ""}`
        : "Record payment to enable the receipt",
    },
    {
      kind: "delivery-note",
      label: "Delivery note",
      allowed: isOrderDocumentAllowed("delivery-note", order),
      state:
        order.packedItems != null && Array.isArray(order.packedItems)
          ? `${(order.packedItems as string[]).length} packed`
          : "Packing not started",
      hint: "Shows packed lines and unpaid warning",
    },
  ]

  const packingLines = items.map((item) => ({
    productId: item.productId,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
  }))
  const packedProductIds = Array.isArray(order.packedItems)
    ? order.packedItems.filter(
        (value): value is string => typeof value === "string",
      )
    : []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/quote-orders"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Orders
          </Link>
          <h1 className="mt-2 text-2xl font-bold">
            Quote {order.reference}
            <Badge
              className="ml-3 align-middle"
              variant="neutral"
              shape="pill"
            >
              {quoteStatusLabel(order.status)}
            </Badge>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Saved {order.createdAt.toLocaleString("en-KE")}
            {order.source ? ` · source: ${order.source}` : ""}
            {order.paidAt ? ` · paid ${order.paidAt.toLocaleString("en-KE")}` : ""}
            {order.dispatchedAt
              ? ` · dispatched ${order.dispatchedAt.toLocaleString("en-KE")}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Message on WhatsApp
          </a>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Status</CardTitle>
        </CardHeader>
        <CardContent>
          <QuoteOrderStatusStepper orderId={order.id} status={order.status} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No line items stored.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="pb-2 pr-3 font-medium">Item</th>
                        <th className="pb-2 pr-3 font-medium">Qty</th>
                        <th className="pb-2 pr-3 font-medium">
                          Unit price (KSh)
                        </th>
                        <th className="pb-2 font-medium">Line total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.productId} className="border-b last:border-0">
                          <td className="py-3 pr-3">
                            <p className="font-medium">{item.name}</p>
                            {item.sourceProject ? (
                              <p className="text-xs text-muted-foreground">
                                {item.sourceProject}
                              </p>
                            ) : null}
                          </td>
                          <td className="py-3 pr-3 tabular-nums">
                            {item.quantity}
                            {item.unit ? ` (${item.unit})` : ""}
                          </td>
                          <td className="py-3 pr-3 tabular-nums">
                            {item.unitPriceCents === null
                              ? "On quotation"
                              : formatKsh(item.unitPriceCents)}
                          </td>
                          <td className="py-3 font-medium tabular-nums">
                            {item.lineTotalCents === null
                              ? "—"
                              : formatKsh(item.lineTotalCents)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium tabular-nums">
                    {formatKsh(order.subtotalCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    VAT ({Math.round(VAT_RATE * 100)}%)
                  </dt>
                  <dd className="font-medium tabular-nums">
                    {formatKsh(order.taxCents)}
                  </dd>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between text-base">
                  <dt className="font-semibold">Total to pay</dt>
                  <dd className="font-bold tabular-nums">
                    {formatKsh(order.totalCents)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                {order.itemCount} line{order.itemCount !== 1 ? "s" : ""} ·{" "}
                {order.unitCount} unit{order.unitCount !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {docMeta.map((doc) => (
                  <li
                    key={doc.kind}
                    className="flex flex-wrap items-start justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{doc.label}</p>
                      <p className="text-sm text-muted-foreground">
                        {doc.hint}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant="neutral">{doc.state}</Badge>
                      {doc.allowed ? (
                        <Link
                          href={`/admin/quote-orders/${order.id}/documents/${doc.kind}`}
                          className="inline-flex min-h-11 items-center rounded-lg border border-input px-3 text-sm font-medium transition-colors hover:bg-accent"
                        >
                          Open
                        </Link>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent>
              <PaymentPanel
                orderId={order.id}
                totalCents={order.totalCents}
                isPaid={Boolean(order.paidAt)}
                paidAt={order.paidAt}
                paymentMode={order.paymentMode}
                paymentCode={order.paymentCode}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Packing</CardTitle>
            </CardHeader>
            <CardContent>
              <PackingPanel
                key={packedProductIds.join("|")}
                orderId={order.id}
                lines={packingLines}
                packedProductIds={packedProductIds}
                packingStarted={order.packedItems != null}
                isPaid={Boolean(order.paidAt)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderOpsPanel
                orderId={order.id}
                waybillNumber={order.waybillNumber}
                courierPartner={order.courierPartner}
                internalNotes={order.internalNotes}
                partners={partners}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-muted-foreground">Name</p>
                <p className="font-medium">{order.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="font-medium">
                  <a
                    href={`tel:${order.phone.replace(/\s+/g, "")}`}
                    className="text-brand hover:underline"
                  >
                    {order.phone}
                  </a>
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Address</p>
                <p className="whitespace-pre-wrap font-medium">
                  {order.address}
                </p>
              </div>
              {order.notes && (
                <div>
                  <p className="text-muted-foreground">Customer notes</p>
                  <p className="whitespace-pre-wrap">{order.notes}</p>
                </div>
              )}
              {details && (
                <>
                  <Separator />
                  <div>
                    <p className="text-muted-foreground">Quote for</p>
                    <p className="font-medium">
                      {quoteForLabel(details.quoteFor)}
                    </p>
                  </div>
                  {details.email && (
                    <div>
                      <p className="text-muted-foreground">Email</p>
                      <p className="font-medium">{details.email}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground">Delivery</p>
                    <p className="font-medium">
                      {details.deliveryMethod === "collect"
                        ? "Collect from shop"
                        : "Countrywide · prepaid"}
                    </p>
                    {details.deliveryMethod === "delivery" &&
                      details.receivingTown && (
                        <p className="text-muted-foreground">
                          Receiving: {details.receivingTown}
                        </p>
                      )}
                    {details.deliveryMethod === "delivery" &&
                      details.receiverPhone && (
                        <p className="text-muted-foreground">
                          Receiver: {details.receiverPhone}
                        </p>
                      )}
                  </div>
                  {isOrg && details && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-muted-foreground">
                          Company details for eTIMS
                        </p>
                        {details.companyName && (
                          <p className="font-medium">{details.companyName}</p>
                        )}
                        {details.kraPin && (
                          <p className="text-muted-foreground">
                            KRA PIN {details.kraPin}
                          </p>
                        )}
                        {details.orgType && (
                          <p className="text-muted-foreground">
                            {details.orgType}
                          </p>
                        )}
                        {details.businessEmail && (
                          <p className="text-muted-foreground">
                            Invoice: {details.businessEmail}
                          </p>
                        )}
                        {details.lpoNumber && (
                          <p className="text-muted-foreground">
                            LPO: {details.lpoNumber}
                          </p>
                        )}
                        <p className="text-muted-foreground">
                          PDF quotation: {details.needPdf ? "Requested" : "No"}
                        </p>
                      </div>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Totals</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium tabular-nums">
                    {formatKsh(order.subtotalCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">VAT</dt>
                  <dd className="font-medium tabular-nums">
                    {formatKsh(order.taxCents)}
                  </dd>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between text-base">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-bold tabular-nums">
                    {formatKsh(order.totalCents)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
