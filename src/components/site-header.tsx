"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav, site } from "@/content/site";

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="mast site-wrap">
      <Link href="/" aria-label={site.name + " home"} className="brand">
        <svg viewBox="0 0 52 36" width="48" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M0 34 8 2h16q10 0 7 11t-13 10h-7L8 34Zm13-18h6q4 0 5-4t-3-3h-6Z"/>
          <path d="M36 2h8l-5 20q-3 12-15 12h-8l2-7h6q6 0 7-5Z"/>
          <circle cx="46" cy="30" r="4" fill="var(--accent)"/>
        </svg>
      </Link>
      <nav aria-label="Primary">
        {nav.map(({ href, label }) => href.startsWith("http") ? (
          <a key={href} href={href} target="_blank" rel="noreferrer noopener">
            {label} <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}
