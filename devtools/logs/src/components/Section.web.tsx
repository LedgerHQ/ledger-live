import type { ReactNode } from "react";

export function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-12 rounded-lg border border-muted-subtle p-16">
      <h2 className="heading-5 text-base">{title}</h2>
      {children}
    </section>
  );
}
