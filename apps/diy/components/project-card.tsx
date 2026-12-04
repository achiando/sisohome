import Link from "next/link"
import Image from "next/image"
import { parseProjectImages } from "@/lib/project-images"
import type { ProjectListItem } from "@/lib/projects"

export function ProjectCard({ project }: { project: ProjectListItem }) {
  const images = parseProjectImages(project.images)
  const first = images[0]

  return (
    <article className="diy-card h-full overflow-hidden transition-shadow hover:shadow-md">
      <Link href={`/projects/${project.slug}`} className="group block h-full">
        <div className="diy-placeholder relative aspect-video overflow-hidden">
          {first ? (
            <Image
              src={first.url}
              alt={first.alt || project.title}
              fill
              sizes="(min-width: 1024px) 33vw, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <p className="text-xs text-muted-foreground">Image coming soon</p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5 p-3.5">
          {project.category && (
            <p className="text-xs text-muted-foreground">
              {project.category}
            </p>
          )}
          <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold text-ink group-hover:text-brand">
            {project.title}
          </h3>
          {project.shortDesc && (
            <p className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">
              {project.shortDesc}
            </p>
          )}
          <span className="mt-1 text-sm font-semibold text-brand">
            View project →
          </span>
        </div>
      </Link>
    </article>
  )
}
