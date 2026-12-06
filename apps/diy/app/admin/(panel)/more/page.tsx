import Link from "next/link"
import {
  ClipboardList,
  FolderKanban,
  Package,
  Settings,
  Tags,
  Users,
} from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { LogoutButton } from "../logout-button"

const links = [
  { href: "/admin", label: "Dashboard", icon: ClipboardList },
  { href: "/admin/quote-orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
]

export default function AdminMorePage() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">More</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Admin tools and shop settings.
        </p>
      </div>

      <ul className="overflow-hidden rounded-2xl border bg-card">
        {links.map((link, index) => {
          const Icon = link.icon
          return (
            <li key={link.href} className={index ? "border-t" : ""}>
              <Link
                href={link.href}
                className="flex min-h-14 items-center gap-3 px-4 text-sm font-medium transition-colors hover:bg-muted/40"
              >
                <Icon className="h-5 w-5 text-muted-foreground" aria-hidden />
                <span className="flex-1">{link.label}</span>
                <span aria-hidden className="text-muted-foreground">
                  ›
                </span>
              </Link>
            </li>
          )
        })}
      </ul>

      <div className="rounded-2xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          Abilahome Electronics · Admin
        </p>
        <div className="mt-3">
          <Badge className="text-[10px] tracking-wider uppercase">Admin</Badge>
        </div>
        <div className="mt-4">
          <LogoutButton />
        </div>
      </div>
    </div>
  )
}
