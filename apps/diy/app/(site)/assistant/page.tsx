import type { Metadata } from "next"
import { getAllProjects, getFeaturedProjects } from "@/lib/projects"
import { AssistantClient } from "./assistant-client"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Project Assistant",
  description:
    "Describe what you want to build and get a parts list with quantities, prices and wiring steps from our catalog — then send the whole quote on WhatsApp.",
  alternates: { canonical: "/assistant" },
}

export default async function AssistantPage() {
  const [featured, all] = await Promise.all([
    getFeaturedProjects(),
    getAllProjects(),
  ])

  const ordered = [
    ...featured,
    ...all.filter((project) => !featured.some((f) => f.id === project.id)),
  ]

  const suggestions = ordered.slice(0, 8).map((project) => ({
    title: project.title,
    slug: project.slug,
  }))

  return <AssistantClient suggestions={suggestions} />
}
