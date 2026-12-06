"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  Package,
  Settings,
  Tags,
  Users,
} from "lucide-react"
import { NavItem } from "@workspace/ui/components/nav-item"

const primary = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/quote-orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
]

const secondary = [
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
]

function isActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-1 flex-col gap-6">
      <div className="flex flex-row gap-1 md:flex-col">
        {primary.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex-1 md:flex-none"
          >
            <NavItem
              label={link.label}
              icon={link.icon}
              active={isActive(pathname, link.href, link.exact)}
            />
          </Link>
        ))}
      </div>

      <div className="hidden md:block">
        <p className="mb-1 px-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Manage
        </p>
        <div className="flex flex-col gap-1">
          {secondary.map((link) => (
            <Link key={link.href} href={link.href}>
              <NavItem
                label={link.label}
                icon={link.icon}
                active={isActive(pathname, link.href)}
              />
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}
