import React, { type ReactNode } from "react";
import { ListItemTitle } from "@ledgerhq/lumen-ui-react";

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
    <section className="flex flex-col gap-8" data-testid={testID}>
      {lock}
      <ListItemTitle>{title}</ListItemTitle>
    </section>
  );
}
