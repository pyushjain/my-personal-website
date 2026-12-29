import Link from "next/link";
import { ProjectPreview } from "@/components/project-preview";
import { SectionHeading } from "@/components/section-heading";
import { featuredProjects } from "@/content/projects";
import { Scene } from "@/components/scene";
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
        <Scene />
        <div className="identity">
          <p className="eyebrow">software developer</p>
          <h1>{site.name.split(" ")[0]}<br />{site.name.split(" ")[1]}<span>.</span></h1>
          <p className="intro">{site.intro}</p>
          <div className="actions">
            <Link href="/work">View my work <span aria-hidden="true">↗</span></Link>
            <Link href="/contact">Let&apos;s build together <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div className="horizon">
          <a href="#selected-work"><span aria-hidden="true">↓</span> Scroll to explore</a>
          <p><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
          </svg>{site.location}</p>
        </div>
      </section>
      <section aria-labelledby="selected-work">
        <SectionHeading id="selected-work">selected work</SectionHeading>
        <div className="mt-5">
          {featuredProjects.map((project, index) => (
            <ProjectPreview
              key={project.slug}
              project={project}
              index={index}
            />
          ))}
        </div>
        <p className="mt-5">
          <Link href="/work">
            all work <span aria-hidden="true">→</span>
          </Link>
        </p>
      </section>
      <section className="section-space max-w-[49rem]">
        <SectionHeading>tools i reach for</SectionHeading>
        <dl className="mt-5 border-t border-rule">
          {tools.map((tool) => (
            <div
              key={tool.group}
              className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[7.5rem_1fr]"
            >
              <dt className="font-medium">{tool.group}</dt>
              <dd className="text-muted">{tool.items}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="section-space border-t border-rule pt-8">
        <h2 className="mt-4 max-w-xl text-balance text-2xl sm:text-3xl">
          let&apos;s build together!!!
        </h2>
        <p className="mt-5">
          <Link href="/contact">
            let&apos;s talk <span aria-hidden="true">→</span>
          </Link>
        </p>
      </section>
    </div>
  );
}
