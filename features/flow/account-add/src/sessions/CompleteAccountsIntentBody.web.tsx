import React, { type ReactNode } from "react";
import { Spinner } from "@ledgerhq/lumen-ui-react";

export type CompleteAccountsIntentBodyProps = {
  readonly title: string;
  readonly testID: string;
  readonly lock: ReactNode;
};

export function CompleteAccountsIntentBody({
  title,
  testID,
  lock,
}: CompleteAccountsIntentBodyProps) {
  return (
    <section className="flex w-full flex-col items-center gap-16 py-24" data-testid={testID}>
      {lock}
      <Spinner size={32} />
      <h3 className="heading-4-semi-bold text-center text-base">{title}</h3>
    </section>
  );
}
