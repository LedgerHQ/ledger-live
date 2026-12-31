import React, { type ReactNode } from "react";

export interface ReadState {
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
}

const statusOf = ({ reading, sourceId, readAt }: ReadState): string => {
  if (reading) return "reading…";
  if (readAt === undefined) return "";
  return `${sourceId ?? "?"} · ${new Date(readAt).toLocaleTimeString()}`;
};

/** The title, its inline controls, the Read, then the data once read or a placeholder. */
export function Section({
  title,
  read,
  onRead,
  controls,
  keepMounted,
  children,
}: Readonly<{
  title: ReactNode;
  read: ReadState;
  onRead: () => void;
  controls?: ReactNode;
  /** Mounts the children before the first read, for views that react to a read answering. */
  keepMounted?: boolean;
  children?: ReactNode;
}>) {
  const fetched = read.readAt !== undefined;
  return (
    <section className="px-16 py-10 border-b border-base flex flex-col gap-6 body-3">
      <div className="flex items-center gap-12">
        <span className="flex-1 min-w-0 break-all body-2-semi-bold text-base">{title}</span>
        {controls}
        <span className="text-muted">{statusOf(read)}</span>
        <button
          type="button"
          disabled={read.reading}
          onClick={onRead}
          className="body-3-semi-bold text-base"
        >
          Read
        </button>
      </div>
      {read.error && !read.reading ? <div className="text-error">{read.error}</div> : null}
      {fetched ? null : (
        <div className="text-muted">{read.reading ? "reading…" : "not fetched yet"}</div>
      )}
      {fetched || keepMounted ? children : null}
    </section>
  );
}

export const NONE: ReadState = { reading: false };

/** The account of a section of a tool of one entity: its UUID, the descriptor revealed on click. */
export function AccountTitle({
  accountUUID,
  descriptor,
}: Readonly<{ accountUUID: string; descriptor?: string }>) {
  return (
    <details>
      <summary className="cursor-pointer font-mono">{accountUUID}</summary>
      {descriptor ? (
        <pre className="body-3 font-mono text-muted whitespace-pre-wrap break-all">
          {descriptor}
        </pre>
      ) : null}
    </details>
  );
}
