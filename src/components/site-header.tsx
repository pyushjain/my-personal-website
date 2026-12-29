import Link from "next/link";
import { nav, site } from "@/content/site";

export function SiteHeader() {
  return (
    <header className="site-wrap masthead">
      <Link href="/" className="brand">
        <svg viewBox="0 0 32 32" width="32" aria-hidden="true">
          {[0, 45, 90, 135].map(angle => (
            <path key={angle} transform={`rotate(${angle} 16 16)`} d="M16 0v32" stroke="var(--accent)" strokeWidth="5.5" />
          ))}
        </svg>
        {site.name}
      </Link>
      <div className="location">
        <svg viewBox="0 0 20 20" width="17" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <circle cx="10" cy="10" r="9" />
          <ellipse cx="10" cy="10" rx="4" ry="9" />
          <path d="M1 10h18" />
        </svg>
        {site.location}
      </div>
      <nav aria-label="Primary">
        <ul className="flex items-center justify-between gap-[3vw]">
          {nav.map(item => (
            <li key={item.href}>
              {item.href.startsWith("http") ? (
                <a href={item.href} target="_blank" rel="noreferrer noopener">
                  {item.label}<span aria-hidden="true"> ↗</span>
                </a>
              ) : (
                <Link href={item.href}>{item.label}</Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
