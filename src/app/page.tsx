import Link from "next/link";
import { ProjectPreview } from "@/components/project-preview";
import { SectionHeading } from "@/components/section-heading";
import { featuredProjects } from "@/content/projects";
import { LineStudy } from "@/components/line-study";
import { site, tools } from "@/content/site";

export default function HomePage() {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    url: site.url,
    jobTitle: "software developer",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hyderabad",
      addressCountry: "IN",
    },
  };
  return (
    <div className="site-wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="hero">
        <div>
          <h1>Software<br />Developer<span>.</span></h1>
          <p>{site.intro}</p>
          <div className="actions">
            <Link href="/work">View my work <span aria-hidden="true">↗</span></Link>
            <Link href="/contact">Let’s build together <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <LineStudy />
      </section>
      <section aria-labelledby="selected-work">
        <div className="section-bar">
          <SectionHeading id="selected-work">Selected work</SectionHeading>
          <Link href="/work">All work <span aria-hidden="true">→</span></Link>
        </div>
        {featuredProjects.map((project, index) => (
          <ProjectPreview key={project.slug} project={project} index={index} />
        ))}
      </section>
      <section className="section-space">
        <SectionHeading>Tools I reach for</SectionHeading>
        <dl className="mt-5 border-t border-rule">
          {tools.map((tool) => (
            <div
              key={tool.group}
              className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[40%_1fr]"
            >
              <dt className="font-medium">{tool.group}</dt>
              <dd className="text-muted">{tool.items}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="section-space border-t border-rule pt-8">
        <h2 className="display">
          Let’s build together!!!
        </h2>
        <p className="mt-5">
          <Link href="/contact">
            Let’s talk <span aria-hidden="true">→</span>
          </Link>
        </p>
      </section>
    </div>
  );
}
