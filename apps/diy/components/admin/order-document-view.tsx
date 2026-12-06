import Link from "next/link"
import { formatKsh } from "@/lib/money"
import type { OrderDocument } from "@/lib/order-documents"
import { DocumentPrintBar } from "./document-print-bar"

const toneClasses: Record<OrderDocument["calloutTone"], string> = {
  info: "border-brand/40 bg-brand-tint text-brand",
  warning: "border-amber-500/50 bg-amber-50 text-amber-900",
  success: "border-emerald-500/40 bg-emerald-50 text-emerald-900",
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatDateTime(date: Date): string {
  return date.toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/**
 * Printable A4 commercial document for a DIY quote order.
 * Brand navy/cyan — not the design pack's green/amber.
 */
export function OrderDocumentView({
  document: doc,
  orderId,
  whatsappHref,
}: {
  document: OrderDocument
  orderId: string
  whatsappHref?: string | null
}) {
  const showPackingColumns = doc.kind === "delivery-note"
  const unpaid = !doc.payment.isPaid

  return (
    <div className="space-y-4" data-print-root>
      <DocumentPrintBar
        orderId={orderId}
        kind={doc.kind}
        whatsappHref={whatsappHref ?? null}
      />

      <article
        className="order-doc mx-auto w-full max-w-[794px] rounded-xl border border-border bg-white p-6 text-slate-900 shadow-sm sm:p-10"
        aria-label={`${doc.meta.title} ${doc.meta.number}`}
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#092F5B] pb-5">
          <div className="min-w-0">
            <p className="text-lg font-bold tracking-tight text-[#092F5B] sm:text-xl">
              {doc.company.name}
            </p>
            <div className="mt-1 space-y-0.5 text-xs text-slate-600 sm:text-sm">
              <p>{doc.company.address}</p>
              <p>
                {doc.company.phone} · {doc.company.email}
              </p>
              {doc.company.kraPin ? <p>KRA PIN {doc.company.kraPin}</p> : null}
              {doc.company.openingHours ? (
                <p>Hours: {doc.company.openingHours}</p>
              ) : null}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-black uppercase tracking-wide text-[#00A6CE] sm:text-2xl">
              {doc.meta.title}
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#092F5B]">
              {doc.meta.number}
            </p>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              {doc.meta.issuedLabel}: {formatDate(doc.meta.issuedAt)}
            </p>
            {doc.meta.secondaryLabel && doc.meta.secondaryValue ? (
              <p className="text-xs text-slate-600 sm:text-sm">
                {doc.meta.secondaryLabel}: {doc.meta.secondaryValue}
              </p>
            ) : null}
            <p className="text-xs text-slate-500 sm:text-sm">
              Status: {doc.statusLabel}
            </p>
          </div>
        </header>

        <div
          className={`mt-5 rounded-lg border px-4 py-3 text-sm ${toneClasses[doc.calloutTone]}`}
          role="status"
        >
          <p className="font-semibold">{doc.calloutTitle}</p>
          <p className="mt-1 leading-relaxed">{doc.calloutBody}</p>
        </div>

        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#092F5B]">
              Bill to
            </h2>
            <div className="mt-1.5 text-sm leading-relaxed">
              <p className="font-semibold">{doc.customer.name}</p>
              <p>{doc.customer.address}</p>
              <p>{doc.customer.phone}</p>
              {doc.customer.email ? <p>{doc.customer.email}</p> : null}
              {doc.customer.companyName ? (
                <p className="mt-1 font-medium">{doc.customer.companyName}</p>
              ) : null}
              {doc.customer.kraPin ? (
                <p className="text-slate-600">KRA PIN {doc.customer.kraPin}</p>
              ) : null}
              {doc.customer.lpoNumber ? (
                <p className="text-slate-600">LPO {doc.customer.lpoNumber}</p>
              ) : null}
              <p className="text-slate-600">
                {doc.customer.quoteForLabel}
                {doc.customer.orgType ? ` · ${doc.customer.orgType}` : ""}
              </p>
            </div>
          </div>
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#092F5B]">
              Delivery & payment
            </h2>
            <div className="mt-1.5 text-sm leading-relaxed">
              <p>
                <span className="text-slate-500">Method:</span>{" "}
                {doc.delivery.methodLabel}
              </p>
              {doc.delivery.receivingTown ? (
                <p>
                  <span className="text-slate-500">Town:</span>{" "}
                  {doc.delivery.receivingTown}
                </p>
              ) : null}
              {doc.delivery.receiverPhone ? (
                <p>
                  <span className="text-slate-500">Receiver:</span>{" "}
                  {doc.delivery.receiverPhone}
                </p>
              ) : null}
              {doc.delivery.courierPartner ? (
                <p>
                  <span className="text-slate-500">Courier:</span>{" "}
                  {doc.delivery.courierPartner}
                </p>
              ) : null}
              {doc.delivery.waybillNumber ? (
                <p>
                  <span className="text-slate-500">Waybill:</span>{" "}
                  {doc.delivery.waybillNumber}
                </p>
              ) : null}
              <p>
                <span className="text-slate-500">Payment:</span>{" "}
                {doc.payment.isPaid ? (
                  <span className="font-semibold text-emerald-700">
                    Paid · {doc.payment.modeLabel}
                    {doc.payment.paymentCode
                      ? ` · ref ${doc.payment.paymentCode}`
                      : ""}
                    {doc.payment.paidAt
                      ? ` · ${formatDateTime(doc.payment.paidAt)}`
                      : ""}
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700">
                    Not paid · due {formatKsh(doc.payment.amountCents)}
                  </span>
                )}
              </p>
            </div>
          </div>
        </section>

        {showPackingColumns ? (
          <section className="mt-5">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#092F5B]">
              Packing checklist
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {doc.packing.packingStarted || doc.packing.packedCount > 0
                ? `${doc.packing.packedCount} of ${doc.packing.lineCount} line${doc.packing.lineCount === 1 ? "" : "s"} packed for this parcel.`
                : `Packing not started — ${doc.packing.lineCount} line${doc.packing.lineCount === 1 ? "" : "s"} to pack.`}
              {unpaid ? (
                <strong className="ml-1 text-amber-800">
                  Unpacked or unpaid items must not leave the shop.
                </strong>
              ) : null}
            </p>
          </section>
        ) : null}

        <section className="mt-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#092F5B] text-[11px] uppercase tracking-wider text-[#092F5B]">
                  <th className="py-2 pr-2 font-bold">#</th>
                  <th className="py-2 pr-2 font-bold">Description</th>
                  <th className="py-2 pr-2 text-right font-bold">Qty</th>
                  <th className="py-2 pr-2 text-right font-bold">Unit (KSh)</th>
                  <th className="py-2 pr-2 text-right font-bold">Amount</th>
                  {showPackingColumns ? (
                    <th className="py-2 text-right font-bold">Packed</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {doc.lines.map((line) => (
                  <tr
                    key={line.productId}
                    className="border-b border-slate-200 align-top last:border-0"
                  >
                    <td className="py-2.5 pr-2 tabular-nums text-slate-500">
                      {line.index}
                    </td>
                    <td className="py-2.5 pr-2">
                      <p className="font-medium">{line.name}</p>
                      {line.sourceProject ? (
                        <p className="text-xs text-slate-500">
                          {line.sourceProject}
                        </p>
                      ) : null}
                      {showPackingColumns && !line.packed && unpaid ? (
                        <p className="text-xs font-semibold text-amber-700">
                          Not paid
                        </p>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-2 text-right tabular-nums">
                      {line.quantity}
                      {line.unit ? (
                        <span className="text-slate-500"> ({line.unit})</span>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-2 text-right tabular-nums">
                      {line.unitPriceCents === null
                        ? "—"
                        : formatKsh(line.unitPriceCents)}
                    </td>
                    <td className="py-2.5 pr-2 text-right font-medium tabular-nums">
                      {line.lineTotalCents === null
                        ? "—"
                        : formatKsh(line.lineTotalCents)}
                    </td>
                    {showPackingColumns ? (
                      <td className="py-2.5 text-right">
                        {line.packed ? (
                          <span className="font-semibold text-emerald-700">
                            ✓ Packed
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-500">
                            — Not packed
                          </span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
                {doc.lines.length === 0 ? (
                  <tr>
                    <td
                      colSpan={showPackingColumns ? 6 : 5}
                      className="py-4 text-slate-500"
                    >
                      No line items.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-5 flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div className="text-sm text-slate-600">
            <p className="font-medium text-slate-800">Notes</p>
            {doc.kind === "quotation" ? (
              <p className="mt-1">
                Quote {doc.quoteReference} · valid until{" "}
                {doc.meta.validUntil ? formatDate(doc.meta.validUntil) : "—"}.
              </p>
            ) : (
              <p className="mt-1">Order {doc.quoteReference}.</p>
            )}
          </div>
          <dl className="min-w-[240px] space-y-1.5 text-sm">
            <div className="flex justify-between gap-8">
              <dt className="text-slate-600">{doc.totals.subtotalLabel}</dt>
              <dd className="tabular-nums">{formatKsh(doc.totals.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between gap-8">
              <dt className="text-slate-600">
                VAT ({doc.totals.vatRatePercent}%)
              </dt>
              <dd className="tabular-nums">{formatKsh(doc.totals.taxCents)}</dd>
            </div>
            <div className="flex justify-between gap-8 border-t-2 border-[#092F5B] pt-2 text-base font-bold text-[#092F5B]">
              <dt>{doc.totals.totalLabel}</dt>
              <dd className="tabular-nums">{formatKsh(doc.totals.totalCents)}</dd>
            </div>
          </dl>
        </section>

        <footer className="mt-8 border-t border-slate-300 pt-4 text-xs leading-relaxed text-slate-600">
          <p>{doc.footerNote}</p>
          <p className="mt-2 text-slate-500">
            {doc.company.name} · {doc.company.phone} · {doc.company.email}
          </p>
        </footer>
      </article>

      <p className="mx-auto max-w-[794px] text-center text-sm text-muted-foreground no-print">
        <Link
          href={`/admin/quote-orders/${orderId}`}
          className="hover:text-foreground"
        >
          ← Back to order {doc.quoteReference}
        </Link>
      </p>
    </div>
  )
}
