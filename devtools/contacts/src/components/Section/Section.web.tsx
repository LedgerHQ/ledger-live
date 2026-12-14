import type { ReactNode } from "react";
import {
  Subheader,
  SubheaderDescription,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";

export function Section({
  title,
  description,
  children,
}: Readonly<{ title: string; description: string; children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-12 px-16 py-16">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle as="h3">{title}</SubheaderTitle>
        </SubheaderRow>
        <SubheaderDescription>{description}</SubheaderDescription>
      </Subheader>
      {children}
    </section>
  );
}
