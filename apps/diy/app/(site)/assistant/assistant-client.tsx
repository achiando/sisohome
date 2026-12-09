"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { Minus, Plus, Send } from "lucide-react"
import { AddProjectToQuote } from "@/components/add-project-to-quote"
import { AddToQuoteButton } from "@/components/add-to-quote-button"
import { formatKsh, formatProductPrice } from "@/lib/money"
import { buildWhatsAppUrl } from "@/lib/quote-order-shared"
import {
  getQuoteBasketCount,
  QUOTE_BASKET_EVENT,
} from "@/lib/quote-basket"

type AssistantProduct = {
  id: string
  name: string
  slug: string
  unit: string | null
  priceCents: number
  image: string | null
  category: { name: string; slug: string }
  quantity?: number
}

type AssistantStep = { title: string; body: string }

type AssistantProject = {
  id: string
  title: string
  slug: string
  category: string | null
  shortDesc: string | null
  steps: AssistantStep[]
  products: AssistantProduct[]
}

type AssistantResult =
  | { type: "project"; project: AssistantProject }
  | { type: "products"; products: AssistantProduct[] }
  | { type: "none" }

type Chip = {
  key: string
  label: string
  kind: "query" | "link" | "steps"
  value?: string
  href?: string
}

type Message = {
  id: number
  role: "user" | "assistant"
  text?: string
  result?: AssistantResult
  chips?: Chip[]
  query?: string
  stepsOpen?: boolean
}

type Suggestion = { title: string; slug: string }

interface AssistantClientProps {
  suggestions: Suggestion[]
}

function lineTotal(product: AssistantProduct, quantity: number): number | null {
  return product.priceCents > 0 ? product.priceCents * quantity : null
}

function projectTotal(
  products: AssistantProduct[],
  quantities: Record<string, number>,
): string | null {
  if (products.length === 0) return null
  let sum = 0
  for (const product of products) {
    const total = lineTotal(product, quantities[product.id] ?? product.quantity ?? 1)
    if (total === null) return null
    sum += total
  }
  return formatKsh(sum)
}

function ProductThumb({ product }: { product: AssistantProduct }) {
  return (
    <div className="diy-placeholder relative h-10 w-10 shrink-0 overflow-hidden rounded-lg sm:h-12 sm:w-12">
      {product.image ? (
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="48px"
          className="object-cover"
        />
      ) : null}
    </div>
  )
}

function ProductRow({
  product,
  quantity,
  showStepper,
  onQuantity,
}: {
  product: AssistantProduct
  quantity: number
  showStepper: boolean
  onQuantity?: (id: string, quantity: number) => void
}) {
  const price = product.priceCents > 0 ? formatKsh(product.priceCents) : null

  return (
    <div className="flex min-h-14 items-center gap-3 border-t border-line py-2.5 first:border-t-0">
      <ProductThumb product={product} />
      <div className="min-w-0 flex-1">
        <Link
          href={`/products/${product.category.slug}/${product.slug}`}
          className="line-clamp-2 text-[13px] font-semibold text-ink hover:text-brand sm:text-sm"
        >
          {product.name}
        </Link>
        <p className="text-[12px] text-muted-foreground">
          Qty {quantity}
          {product.unit ? ` (${product.unit})` : ""}
        </p>
      </div>
      <b className="shrink-0 text-[13px] text-ink">
        {price ?? "On request"}
      </b>
      {showStepper && onQuantity ? (
        <div className="flex shrink-0 items-center rounded-lg border border-line bg-white">
          <button
            type="button"
            aria-label={`Fewer ${product.name}`}
            className="flex h-11 w-10 items-center justify-center text-lg text-ink disabled:opacity-40"
            disabled={quantity <= 1}
            onClick={() => onQuantity(product.id, Math.max(1, quantity - 1))}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <b className="min-w-5 text-center text-[13px] text-ink">{quantity}</b>
          <button
            type="button"
            aria-label={`More ${product.name}`}
            className="flex h-11 w-10 items-center justify-center text-lg text-ink"
            onClick={() => onQuantity(product.id, quantity + 1)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function AssistantClient({ suggestions }: AssistantClientProps) {
  const nextId = useRef(2)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [quoteCount, setQuoteCount] = useState(0)
  const [messages, setMessages] = useState<Message[]>(() => [
    {
      id: 1,
      role: "assistant",
      text: "Tell me what you want to build or fix. I'll list the parts from our catalog with quantities, prices and wiring steps — and if we don't have it yet, I'll hand you to our team on WhatsApp.",
      chips: suggestions.slice(0, 4).map((suggestion, index) => ({
        key: `suggestion-${index}`,
        label: suggestion.title,
        kind: "query" as const,
        value: suggestion.title,
      })),
    },
  ])

  useEffect(() => {
    const sync = () => setQuoteCount(getQuoteBasketCount())
    sync()
    window.addEventListener(QUOTE_BASKET_EVENT, sync)
    return () => window.removeEventListener(QUOTE_BASKET_EVENT, sync)
  }, [])

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, loading])

  // Chat page: the document never scrolls — only the message list does.
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtml = html.style.overflow
    const prevBody = body.style.overflow
    html.style.overflow = "hidden"
    body.style.overflow = "hidden"
    return () => {
      html.style.overflow = prevHtml
      body.style.overflow = prevBody
    }
  }, [])

  const latest = [...messages].reverse().find((message) => message.result)

  const handleQuantity = useCallback((id: string, quantity: number) => {
    setQuantities((current) => ({ ...current, [id]: Math.max(1, quantity) }))
  }, [])

  const ask = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim()
      if (!query || loading) return

      setLoading(true)
      setInput("")

      const userId = nextId.current++
      setMessages((current) => [
        ...current,
        { id: userId, role: "user", text: query },
      ])

      try {
        const response = await fetch(
          `/api/assistant?q=${encodeURIComponent(query)}`,
        )
        if (!response.ok) throw new Error("lookup failed")
        const data = (await response.json()) as {
          success: boolean
          type: "project" | "products" | "none"
          project?: AssistantProject
          products?: AssistantProduct[]
        }

        const assistantId = nextId.current++

        if (data.type === "project" && data.project) {
          const project = data.project
          const initial: Record<string, number> = {}
          for (const product of project.products) {
            initial[product.id] = product.quantity ?? 1
          }
          setQuantities(initial)

          const chips: Chip[] = []
          if (project.steps.length > 0) {
            chips.push({
              key: "steps",
              label: "Show wiring steps",
              kind: "steps",
            })
          }
          if (project.category) {
            chips.push({
              key: "category",
              label: `More ${project.category}`,
              kind: "link",
              href: `/projects?category=${encodeURIComponent(project.category)}`,
            })
          }
          chips.push({
            key: "project",
            label: "View project page",
            kind: "link",
            href: `/projects/${project.slug}`,
          })

          setMessages((current) => [
            ...current,
            {
              id: assistantId,
              role: "assistant",
              text:
                project.shortDesc ||
                `Found a matching build — ${project.title}. Here is what you need:`,
              result: { type: "project", project },
              chips,
            },
          ])
        } else if (data.type === "products" && data.products) {
          const products = data.products
          setMessages((current) => [
            ...current,
            {
              id: assistantId,
              role: "assistant",
              text: "No project guide matches that yet, but these parts from our catalog do:",
              result: { type: "products", products },
              chips: [
                {
                  key: "projects",
                  label: "Browse all projects",
                  kind: "link",
                  href: "/projects",
                },
              ],
            },
          ])
        } else {
          setMessages((current) => [
            ...current,
            {
              id: assistantId,
              role: "assistant",
              text: "I couldn't find a match in our catalog yet. Send it to our team on WhatsApp and we'll help you put a parts list together.",
              result: { type: "none" },
              query,
              chips: [
                {
                  key: "projects",
                  label: "Browse all projects",
                  kind: "link",
                  href: "/projects",
                },
                ...suggestions.slice(0, 2).map((suggestion, index) => ({
                  key: `alt-${index}`,
                  label: suggestion.title,
                  kind: "query" as const,
                  value: suggestion.title,
                })),
              ],
            },
          ])
        }
      } catch {
        const errorId = nextId.current++
        setMessages((current) => [
          ...current,
          {
            id: errorId,
            role: "assistant",
            text: "I couldn't reach the catalog just now. Try again in a moment.",
            chips: [{ key: "retry", label: "Try again", kind: "query", value: query }],
          },
        ])
      } finally {
        setLoading(false)
      }
    },
    [loading, suggestions],
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void ask(input)
  }

  const handleChip = (message: Message, chip: Chip) => {
    if (chip.kind === "query" && chip.value) {
      void ask(chip.value)
      return
    }
    if (chip.kind === "steps") {
      setMessages((current) =>
        current.map((entry) =>
          entry.id === message.id
            ? { ...entry, stepsOpen: !entry.stepsOpen }
            : entry,
        ),
      )
    }
  }

  const renderChip = (message: Message, chip: Chip) => {
    const isSteps = chip.kind === "steps"
    const label =
      isSteps && message.stepsOpen ? "Hide wiring steps" : chip.label

    if (chip.kind === "link" && chip.href) {
      return (
        <Link
          key={chip.key}
          href={chip.href}
          className="diy-chip flex items-center border-brand text-brand hover:bg-brand-tint"
        >
          {chip.label}
        </Link>
      )
    }

    return (
      <button
        key={chip.key}
        type="button"
        onClick={() => handleChip(message, chip)}
        className="diy-chip flex items-center border-brand text-brand hover:bg-brand-tint"
      >
        {label}
      </button>
    )
  }

  const latestProject =
    latest?.result?.type === "project" ? latest.result.project : null
  const latestProducts =
    latest?.result?.type === "products" ? latest.result.products : null

  return (
    <div className="flex h-[calc(100dvh-100px-65px-env(safe-area-inset-bottom))] flex-col md:h-[calc(100dvh-100px)]">
      <div className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5">
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr] lg:gap-6">
          {/* Conversation */}
          <section
            className="diy-card flex min-h-0 flex-col overflow-hidden"
            aria-label="Project Assistant conversation"
          >
            <header className="border-b border-line px-4 py-4 sm:px-5">
              <h1 className="font-heading text-lg font-bold text-ink sm:text-xl">
                Project Assistant
              </h1>
              <p className="text-[13px] text-muted-foreground">
                Parts, steps and quotes for what you want to build
              </p>
            </header>

            <div
              ref={scrollRef}
              aria-live="polite"
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-cream p-4 sm:p-5"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.role === "user"
                      ? "flex flex-col items-end gap-3"
                      : "flex flex-col items-start gap-3"
                  }
                >
                  <div
                    className={
                      message.role === "user"
                        ? "max-w-[85%] rounded-[16px_16px_4px_16px] bg-ink px-3.5 py-3 text-sm leading-snug text-white sm:max-w-[80%]"
                        : "max-w-[95%] rounded-[16px_16px_16px_4px] border border-line bg-white px-4 py-3 text-sm leading-relaxed text-ink sm:max-w-[92%]"
                    }
                  >
                    {message.text}
                  </div>

                  {message.result?.type === "project" ? (
                    <ProjectPartsCard
                      project={message.result.project}
                      quantities={quantities}
                      onQuantity={handleQuantity}
                      showStepper={false}
                      onShowSteps={() => handleChip(message, { key: "steps", label: "Show wiring steps", kind: "steps" })}
                      stepsOpen={Boolean(message.stepsOpen)}
                      className="lg:hidden"
                    />
                  ) : null}

                  {message.result?.type === "products" ? (
                    <div className="diy-card w-full p-4 lg:hidden">
                      <h2 className="font-heading text-[15px] font-bold text-ink">
                        Matching parts
                      </h2>
                      <div className="mt-2">
                        {message.result.products.map((product) => (
                          <div key={product.id} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
                            <ProductRow
                              product={product}
                              quantity={1}
                              showStepper={false}
                            />
                            <div className="mt-2">
                              <AddToQuoteButton product={product} variant="yellow" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {message.result?.type === "none" && message.query ? (
                    <div className="diy-card w-full p-4 lg:hidden">
                      <p className="text-[13px] leading-relaxed text-muted-foreground">
                        Send this description to our team and we&apos;ll help
                        you list the parts.
                      </p>
                      <a
                        href={buildWhatsAppUrl(
                          `Hi Abilahome, I'm looking for parts for this project: "${message.query}". Can you help me put a list together?`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="diy-btn mt-3 w-full bg-brand text-white"
                      >
                        Send on WhatsApp
                      </a>
                      <p className="mt-3 text-xs text-muted-foreground">
                        WhatsApp is handled by our team under the{" "}
                        <a
                          href="/privacy"
                          className="font-medium text-brand underline underline-offset-2"
                        >
                          privacy policy
                        </a>
                        .
                      </p>
                    </div>
                  ) : null}

                  {message.chips && message.chips.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {message.chips.map((chip) => renderChip(message, chip))}
                    </div>
                  ) : null}
                </div>
              ))}

              {loading ? (
                <div
                  className="max-w-[95%] rounded-[16px_16px_16px_4px] border border-line bg-white px-4 py-3 text-sm text-muted-foreground"
                  role="status"
                >
                  <span className="animate-pulse">Looking in the catalog…</span>
                </div>
              ) : null}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-line bg-white p-3 sm:px-5"
            >
              <label htmlFor="assistant-query" className="sr-only">
                Describe your project
              </label>
              <input
                id="assistant-query"
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Describe your project"
                maxLength={300}
                autoComplete="off"
                className="diy-input min-h-[48px] rounded-xl border-ink bg-cream pl-4 focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cta"
              />
              <button
                type="submit"
                aria-label="Send"
                disabled={loading || input.trim().length === 0}
                className="diy-btn h-12 w-12 shrink-0 rounded-xl bg-brand text-white disabled:opacity-50"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </section>

          {/* Desktop side panel */}
          <aside className="hidden min-h-0 overflow-y-auto lg:block">
            {latestProject ? (
              <div className="diy-card flex flex-col gap-3 p-5">
                <div>
                  <h2 className="font-heading text-lg font-bold text-ink">
                    {latestProject.title}
                  </h2>
                  <p className="text-[13px] text-muted-foreground">
                    Suggested parts
                  </p>
                </div>

                <div>
                  {latestProject.products.map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      quantity={quantities[product.id] ?? product.quantity ?? 1}
                      showStepper
                      onQuantity={handleQuantity}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-line pt-3">
                  <b className="text-sm text-ink">Total</b>
                  <b className="font-heading text-xl text-ink">
                    {projectTotal(latestProject.products, quantities) ??
                      "On request"}
                  </b>
                </div>

                <AddProjectToQuote
                  project={{
                    id: latestProject.id,
                    title: latestProject.title,
                    products: latestProject.products.map((product) => ({
                      id: product.id,
                      name: product.name,
                      categorySlug: product.category.slug,
                      slug: product.slug,
                      quantity: product.quantity ?? 1,
                      unit: product.unit,
                      price: formatProductPrice(product.priceCents),
                      priceCents: product.priceCents,
                    })),
                  }}
                  quantities={quantities}
                  label="Add all to quote"
                  helperText={`Adds all ${latestProject.products.length} parts with the quantities shown. You can edit everything in your quote.`}
                />

                <Link
                  href="/quote"
                  className="diy-btn w-full border-[1.5px] border-ink bg-transparent text-ink"
                >
                  View quote{quoteCount > 0 ? ` (${quoteCount})` : ""}
                </Link>

                {latestProject.steps.length > 0 ? (
                  <div className="border-t border-line pt-3">
                    <WiringSteps steps={latestProject.steps} />
                  </div>
                ) : null}
              </div>
            ) : latestProducts ? (
              <div className="diy-card flex flex-col gap-3 p-5">
                <div>
                  <h2 className="font-heading text-lg font-bold text-ink">
                    Matching parts
                  </h2>
                  <p className="text-[13px] text-muted-foreground">
                    From our catalog
                  </p>
                </div>
                <div>
                  {latestProducts.map((product) => (
                    <div key={product.id} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
                      <ProductRow
                        product={product}
                        quantity={1}
                        showStepper={false}
                      />
                      <div className="mt-2">
                        <AddToQuoteButton product={product} variant="yellow" />
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  href="/quote"
                  className="diy-btn w-full border-[1.5px] border-ink bg-transparent text-ink"
                >
                  View quote{quoteCount > 0 ? ` (${quoteCount})` : ""}
                </Link>
              </div>
            ) : (
              <div className="diy-card flex flex-col gap-4 p-5">
                <h2 className="font-heading text-lg font-bold text-ink">
                  {latest?.result?.type === "none"
                    ? "Not in the catalog yet"
                    : "How it works"}
                </h2>
                {latest?.result?.type === "none" ? (
                  <>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Send it to our team on WhatsApp and we&apos;ll help you
                      put a parts list together.
                    </p>
                    <a
                      href={buildWhatsAppUrl(
                        `Hi Abilahome, I'm looking for parts for this project: "${latest.query ?? ""}". Can you help me put a list together?`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="diy-btn w-full bg-brand text-white"
                    >
                      Send on WhatsApp
                    </a>
                    <p className="text-xs text-muted-foreground">
                      WhatsApp is handled by our team under the{" "}
                      <a
                        href="/privacy"
                        className="font-medium text-brand underline underline-offset-2"
                      >
                        privacy policy
                      </a>
                      .
                    </p>
                  </>
                ) : (
                  <ol className="flex flex-col gap-3">
                    <li className="flex gap-3 text-sm text-muted-foreground">
                      <b className="font-heading text-ink">1</b>
                      Describe what you want to build or fix.
                    </li>
                    <li className="flex gap-3 text-sm text-muted-foreground">
                      <b className="font-heading text-ink">2</b>
                      We match it against our project guides and list the
                      parts with quantities and prices.
                    </li>
                    <li className="flex gap-3 text-sm text-muted-foreground">
                      <b className="font-heading text-ink">3</b>
                      Add everything to your quote and send it on WhatsApp.
                    </li>
                  </ol>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

function WiringSteps({ steps }: { steps: AssistantStep[] }) {
  return (
    <div>
      <h3 className="font-heading text-sm font-bold text-ink">Wiring steps</h3>
      <ol className="mt-2 flex flex-col gap-3">
        {steps.map((step, index) => (
          <li key={index} className="text-[13px] leading-relaxed text-muted-foreground">
            <b className="text-ink">
              {index + 1}. {step.title}
            </b>
            <br />
            {step.body}
          </li>
        ))}
      </ol>
    </div>
  )
}

function ProjectPartsCard({
  project,
  quantities,
  onQuantity,
  showStepper,
  onShowSteps,
  stepsOpen,
  className,
}: {
  project: AssistantProject
  quantities: Record<string, number>
  onQuantity: (id: string, quantity: number) => void
  showStepper: boolean
  onShowSteps: () => void
  stepsOpen: boolean
  className?: string
}) {
  return (
    <div className={`diy-card w-full p-4 ${className ?? ""}`}>
      <h2 className="font-heading text-[15px] font-bold text-ink">
        {project.title}
      </h2>
      <div className="mt-1">
        {project.products.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
            quantity={quantities[product.id] ?? product.quantity ?? 1}
            showStepper={showStepper}
            onQuantity={onQuantity}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <AddProjectToQuote
          project={{
            id: project.id,
            title: project.title,
            products: project.products.map((product) => ({
              id: product.id,
              name: product.name,
              categorySlug: product.category.slug,
              slug: product.slug,
              quantity: product.quantity ?? 1,
              unit: product.unit,
              price: formatProductPrice(product.priceCents),
              priceCents: product.priceCents,
            })),
          }}
          quantities={quantities}
          label="Add all to quote"
          helperText={`Adds all ${project.products.length} parts with the quantities shown. You can edit everything in your quote.`}
        />
        {project.steps.length > 0 ? (
          <button
            type="button"
            onClick={onShowSteps}
            className="diy-btn w-full border-[1.5px] border-ink bg-transparent text-ink"
          >
            {stepsOpen ? "Hide wiring steps" : "Show wiring steps"}
          </button>
        ) : null}
      </div>

      {stepsOpen && project.steps.length > 0 ? (
        <div className="mt-4 border-t border-line pt-3">
          <WiringSteps steps={project.steps} />
        </div>
      ) : null}
    </div>
  )
}
