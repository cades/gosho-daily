import type { ReactNode } from "react";
import type { Link } from "~/reading/load";

export function ExternalLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only">（另開新分頁）</span>
    </a>
  );
}

export function ExternalLinks({ links }: { links: Link[] }) {
  if (links.length === 0) return null;
  return (
    <section aria-labelledby="links-heading" className="mt-12">
      <h2 id="links-heading" className="font-serif text-lg font-bold">
        延伸閱讀
      </h2>
      <ul className="mt-3 space-y-2">
        {links.map((link) => (
          <li key={link.url}>
            <ExternalLink
              href={link.url}
              className="text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
            >
              {link.title}
            </ExternalLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
