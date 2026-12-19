import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import { remarkSourceTags } from "~/content/remarkSourceTags";

import { ExternalLink } from "./ExternalLinks";
import { SourceTag } from "./SourceTag";

const remarkPlugins = [remarkSourceTags];

const components = {
  a: ({ href, children }) =>
    href && /^https?:\/\//.test(href) ? (
      <ExternalLink href={href} className="text-accent underline">
        {children}
      </ExternalLink>
    ) : (
      <a href={href} className="text-accent underline">
        {children}
      </a>
    ),
  h3: ({ children }) => (
    <h4 className="mt-6 text-base font-semibold first:mt-0">{children}</h4>
  ),
  p: ({ children }) => <p className="mt-3 first:mt-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="mt-3 list-disc space-y-1 pl-6">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-3 list-decimal space-y-1 pl-6">{children}</ol>
  ),
  "source-tag": ({ "data-raw": raw }: { "data-raw"?: string }) => (
    <SourceTag raw={raw ?? ""} />
  ),
} as Components;

export function Markdown({ text }: { text: string }) {
  return (
    <div className="leading-[1.9]">
      <ReactMarkdown remarkPlugins={remarkPlugins} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
