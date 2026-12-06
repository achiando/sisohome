import type { Metadata } from "next"
import { prisma } from "@/lib/db"
import { SettingsForm } from "./settings-form"
import { CourierPartnersPanel, type AdminCourier } from "./courier-partners"

export const metadata: Metadata = {
  title: "Settings - Abilahome Electronics Admin",
}

export default async function AdminSettingsPage() {
  const [settings, couriers] = await Promise.all([
    prisma.diySettings.findUnique({ where: { id: "default" } }),
    prisma.diyCourierPartner.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ])

  const courierRows: AdminCourier[] = couriers.map((courier) => ({
    id: courier.id,
    name: courier.name,
    isActive: courier.isActive,
    sortOrder: courier.sortOrder,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Shop details shown to customers, and the courier partners used for
          delivery quotes.
        </p>
      </div>

      <SettingsForm
        settings={{
          shopAddress: settings?.shopAddress ?? "",
          openingHours: settings?.openingHours ?? "",
          whatsappQuotes: settings?.whatsappQuotes ?? "",
          paymentMethods: settings?.paymentMethods ?? "",
        }}
      />

      <CourierPartnersPanel couriers={courierRows} />
    </div>
  )
}
