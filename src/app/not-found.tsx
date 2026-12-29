import Link from "next/link";

export default function NotFound() {
  return (
    <section className="site-wrap page-intro">
      <h1>not found</h1>

      <p className="mt-3">
        there is no page at this address. it may have been renamed, or it may never
        have existed.
      </p>

      <p className="mt-5">
        <Link href="/">go home</Link>
      </p>
    </section>
  );
}
