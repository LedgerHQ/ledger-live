import React, { type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { openURL } from "~/renderer/linking";

const RELEASE_NOTES_LINK_EVENT = "OsUpdateReleaseNotesLink";

const renderers = {
  paragraph: ({ children }: { children: ReactNode }) => (
    <p className="mb-16 body-2 text-muted">{children}</p>
  ),
  heading: ({ children }: { children: ReactNode }) => (
    <h3 className="mt-16 mb-8 heading-5-semi-bold text-base">{children}</h3>
  ),
  strong: ({ children }: { children: ReactNode }) => (
    <strong className="body-2-semi-bold text-base">{children}</strong>
  ),
  list: ({ children }: { children: ReactNode }) => (
    <ul className="mb-16 list-disc pl-24 body-2 text-muted">{children}</ul>
  ),
  link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a
      href={href}
      className="text-base underline"
      onClick={event => {
        event.preventDefault();
        openURL(href, RELEASE_NOTES_LINK_EVENT);
      }}
    >
      {children}
    </a>
  ),
};

/** Release notes markdown, rendered without raw HTML and with its links opened in the browser. */
export function ReleaseNotes({ markdown }: Readonly<{ markdown: string }>) {
  return <ReactMarkdown source={markdown} escapeHtml renderers={renderers} />;
}
