"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Search } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { formatProductPrice } from "@/lib/money"

type ApiProduct = {
  id: string
  name: string
  slug: string
  category: { name: string; slug: string }
  priceCents: number
  unit: string | null
  image: string | null
  score: number
  reasons: string[]
}

type ApiCategory = { id: string; name: string; slug: string }

type ApiProject = {
  title: string
  slug: string
  shortDesc: string | null
  category: string | null
}

type ApiResults = {
  query: string
  products: ApiProduct[]
  categories: ApiCategory[]
  projects: ApiProject[]
  totals: { products: number; categories: number; projects: number }
}

type Option =
  | { kind: "product"; product: ApiProduct }
  | { kind: "category"; category: ApiCategory }
  | { kind: "project"; project: ApiProject }
  | { kind: "all" }

const DEBOUNCE_MS = 250

/**
 * Search combobox: fetches suggestions in the background while the
 * user types and only navigates on an explicit commit (Enter or a
 * click) — never on a mere keystroke. The form keeps a plain GET
 * action for no-JS fallback.
 */
export function SearchBox({
  className,
  inputClassName,
  placeholder = "Search parts, e.g. HC-SR04, 10k resistor",
  autoFocus = false,
  initialQuery = "",
}: {
  className?: string
  inputClassName?: string
  placeholder?: string
  autoFocus?: boolean
  initialQuery?: string
}) {
  const router = useRouter()
  const rootRef = useRef<HTMLFormElement>(null)
  const optionRefs = useRef<Array<HTMLElement | null>>([])

  const [q, setQ] = useState(initialQuery)
  const [results, setResults] = useState<ApiResults | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const baseId = useId()
  const listId = `${baseId}-list`
  const trimmed = q.trim()

  /* Debounced background fetch (aborts stale requests). */
  useEffect(() => {
    if (trimmed.length < 2) return

    const controller = new AbortController()

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        })
        if (!res.ok) return
        const data = (await res.json()) as ApiResults
        if (controller.signal.aborted) return
        setResults(data)
        setActive(-1)
        setOpen(true)
      } catch {
        // Aborted or network error — keep the current UI as-is.
      }
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed])

  /* Fresh suggestions win; stale ones stay visible while the next
     fetch is in flight so the list doesn't flicker per keystroke. */
  const fresh = results && results.query === trimmed ? results : null
  const source = fresh ?? results

  const options: Option[] = []
  if (source) {
    for (const product of source.products.slice(0, 5)) {
      options.push({ kind: "product", product })
    }
    for (const category of source.categories.slice(0, 3)) {
      options.push({ kind: "category", category })
    }
    for (const project of source.projects.slice(0, 2)) {
      options.push({ kind: "project", project })
    }
    if (options.length > 0) options.push({ kind: "all" })
  }

  let optionIndex = 0
  const productOptions: Array<{ index: number; product: ApiProduct }> = []
  const categoryOptions: Array<{ index: number; category: ApiCategory }> = []
  const projectOptions: Array<{ index: number; project: ApiProject }> = []
  let allIndex = -1
  for (const opt of options) {
    if (opt.kind === "product") productOptions.push({ index: optionIndex++, product: opt.product })
    else if (opt.kind === "category") categoryOptions.push({ index: optionIndex++, category: opt.category })
    else if (opt.kind === "project") projectOptions.push({ index: optionIndex++, project: opt.project })
    else allIndex = optionIndex++
  }

  const go = (href: string) => {
    setOpen(false)
    setActive(-1)
    router.push(href)
  }

  const selectOption = (opt: Option) => {
    if (opt.kind === "product") {
      go(`/products/${opt.product.category.slug}/${opt.product.slug}`)
    } else if (opt.kind === "category") {
      go(`/products/${opt.category.slug}`)
    } else if (opt.kind === "project") {
      go(`/projects/${opt.project.slug}`)
    } else {
      go(`/search?q=${encodeURIComponent(trimmed)}`)
    }
  }

  /* Keep the active option in view for keyboard users. */
  useEffect(() => {
    if (active >= 0) {
      optionRefs.current[active]?.scrollIntoView({ block: "nearest" })
    }
  }, [active])

  /* Close when clicking outside. */
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setActive(-1)
      }
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (active >= 0 && options[active]) {
      event.preventDefault()
      selectOption(options[active])
      return
    }
    if (trimmed.length === 0) {
      event.preventDefault()
      return
    }
    // Commit: navigate in-app (form action still covers no-JS).
    event.preventDefault()
    setOpen(false)
    setActive(-1)
    router.push(`/search?q=${encodeURIComponent(trimmed)}`)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      if (options.length === 0) return
      event.preventDefault()
      setOpen(true)
      setActive((current) => (current + 1) % options.length)
    } else if (event.key === "ArrowUp") {
      if (options.length === 0) return
      event.preventDefault()
      setActive((current) =>
        current <= 0 ? options.length - 1 : current - 1,
      )
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault()
        setOpen(false)
        setActive(-1)
      }
    }
    // Enter is handled by onSubmit (respects the active option).
  }

  const showNoMatches = fresh !== null && options.length === 0
  const showDropdown =
    open &&
    trimmed.length >= 2 &&
    source !== null &&
    (options.length > 0 || showNoMatches)
  const noMatches = showDropdown && showNoMatches
  const activeId =
    showDropdown && active >= 0 ? `${baseId}-opt-${active}` : undefined

  const rowClass = (index: number) =>
    `flex w-full items-center gap-3 px-3 py-2.5 text-left ${
      active === index ? "bg-muted" : "hover:bg-muted/60"
    }`

  return (
    <form
      ref={rootRef}
      action="/search"
      method="get"
      role="search"
      className={className}
      onSubmit={handleSubmit}
    >
      <div className="relative">
        <Input
          type="search"
          name="q"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-label="Search products and projects"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listId : undefined}
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          leftIcon={<Search className="size-4" aria-hidden="true" />}
          className={inputClassName}
        />

        {showDropdown && (
          <div
            id={listId}
            role="listbox"
            aria-label="Search suggestions"
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-white shadow-lg"
          >
            {noMatches && (
              <p className="px-4 py-3 text-sm text-muted-foreground">
                No matches for &ldquo;{trimmed}&rdquo;.
              </p>
            )}

            {productOptions.length > 0 && (
              <>
                <p className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Products
                </p>
                {productOptions.map(({ index, product }) => (
                  <button
                    key={product.id}
                    type="button"
                    id={`${baseId}-opt-${index}`}
                    role="option"
                    aria-selected={active === index}
                    ref={(el) => {
                      optionRefs.current[index] = el
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() =>
                      selectOption({ kind: "product", product })
                    }
                    className={rowClass(index)}
                  >
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {product.image && (
                        <Image
                          src={product.image}
                          alt=""
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {product.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {product.category.name}
                        {formatProductPrice(product.priceCents)
                          ? ` · ${formatProductPrice(product.priceCents)}`
                          : ""}
                      </span>
                      {product.reasons.length > 0 && (
                        <span className="mt-0.5 flex flex-wrap gap-1">
                          {product.reasons.map((reason) => (
                            <span
                              key={reason}
                              className="rounded-full bg-cta/15 px-1.5 py-0.5 text-[10px] font-medium text-ink"
                            >
                              {reason}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </button>
                ))}
              </>
            )}

            {categoryOptions.length > 0 && (
              <>
                <p className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Categories
                </p>
                {categoryOptions.map(({ index, category }) => (
                  <button
                    key={category.id}
                    type="button"
                    id={`${baseId}-opt-${index}`}
                    role="option"
                    aria-selected={active === index}
                    ref={(el) => {
                      optionRefs.current[index] = el
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() =>
                      selectOption({ kind: "category", category })
                    }
                    className={rowClass(index)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {category.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        Category
                      </span>
                    </span>
                  </button>
                ))}
              </>
            )}

            {projectOptions.length > 0 && (
              <>
                <p className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Projects
                </p>
                {projectOptions.map(({ index, project }) => (
                  <button
                    key={project.slug}
                    type="button"
                    id={`${baseId}-opt-${index}`}
                    role="option"
                    aria-selected={active === index}
                    ref={(el) => {
                      optionRefs.current[index] = el
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() =>
                      selectOption({ kind: "project", project })
                    }
                    className={rowClass(index)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {project.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        Project
                        {project.category ? ` · ${project.category}` : ""}
                      </span>
                    </span>
                  </button>
                ))}
              </>
            )}

            {allIndex >= 0 && (
              <button
                type="button"
                id={`${baseId}-opt-${allIndex}`}
                role="option"
                aria-selected={active === allIndex}
                ref={(el) => {
                  optionRefs.current[allIndex] = el
                }}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(allIndex)}
                onClick={() =>
                  selectOption({ kind: "all" })
                }
                className={`${rowClass(allIndex)} border-t border-line text-sm font-semibold text-brand`}
              >
                See all results for &ldquo;{trimmed}&rdquo;
              </button>
            )}
          </div>
        )}
      </div>
    </form>
  )
}
