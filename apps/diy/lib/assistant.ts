import { tokenizeQuery } from "./search"
import type { ProjectListItem } from "./projects"

/**
 * Deterministic Project Assistant matching.
 *
 * No AI: a description is tokenized, scored against the real project
 * catalog (title > shortDesc/category/slug), and the best hit wins.
 * Queries that match no project fall through to product search, then
 * to a WhatsApp handoff — never a fabricated answer.
 */

/** Filler words that must not influence a match score. */
const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do",
  "for", "from", "get", "give", "has", "have", "how", "i", "if", "in",
  "into", "is", "it", "its", "make", "me", "my", "need", "needs", "of",
  "on", "or", "our", "please", "project", "projects", "some", "that",
  "the", "them", "then", "there", "these", "they", "this", "to", "use",
  "want", "wants", "we", "what", "when", "which", "will", "with", "you",
  "your",
])

const MIN_QUERY_LENGTH = 2
const MAX_QUERY_LENGTH = 300
const MIN_PROJECT_SCORE = 6

export { MIN_QUERY_LENGTH, MAX_QUERY_LENGTH }

/** Lowercased, stopword-free, lightly singularized query tokens. */
export function assistantTokens(query: string): string[] {
  return tokenizeQuery(query)
    .map((tokenVariants) => tokenVariants[0] ?? "")
    .filter((token) => token.length > 1 && !STOPWORDS.has(token))
    .map((token) =>
      token.length > 3 && token.endsWith("s") ? token.slice(0, -1) : token,
    )
}

export function isValidAssistantQuery(query: string): boolean {
  const trimmed = query.trim()
  return trimmed.length >= MIN_QUERY_LENGTH && trimmed.length <= MAX_QUERY_LENGTH
}

/**
 * Score a project against the query. A full-title hit is decisive;
 * otherwise every token found in the title counts more than one found
 * only in the description, category or slug.
 */
export function scoreProject(
  project: ProjectListItem,
  tokens: string[],
  fullQuery: string,
): number {
  const title = project.title.toLowerCase()
  const context = [
    project.shortDesc ?? "",
    project.category ?? "",
    project.slug,
  ]
    .join(" ")
    .toLowerCase()

  let score = 0
  const normalizedQuery = fullQuery.trim().toLowerCase()
  if (normalizedQuery.length >= 4 && title.includes(normalizedQuery)) {
    score += 100
  }

  for (const token of tokens) {
    if (title.includes(token)) score += 6
    else if (context.includes(token)) score += 2
  }

  return score
}

export type ProjectMatch = { slug: string; score: number }

/** Best scoring candidate at or above the title-hit threshold, if any. */
export function pickBestProject(
  candidates: ProjectListItem[],
  tokens: string[],
  fullQuery: string,
): ProjectMatch | null {
  let best: ProjectMatch | null = null

  for (const candidate of candidates) {
    const score = scoreProject(candidate, tokens, fullQuery)
    if (score >= MIN_PROJECT_SCORE && (!best || score > best.score)) {
      best = { slug: candidate.slug, score }
    }
  }

  return best
}
