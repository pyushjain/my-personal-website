import type { Project } from "@/content/projects";

export function ProjectPreview({
  project,
  index,
  headingLevel = 3,
}: {
  project: Project;
  index: number;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <article className="project">
      <span className="number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <Heading>{project.title}</Heading>
      <div className="summary">
        <p>{project.subtitle}</p>
        <p className="mt-2 text-muted">{project.description}</p>
        <p className="tags">{project.tags.join("  /  ")}</p>
      </div>
      {project.links?.length ? (
        <ul>
          {project.links.map(link => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noreferrer noopener">
                {link.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
