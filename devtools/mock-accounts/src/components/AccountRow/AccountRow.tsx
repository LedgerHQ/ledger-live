import {
  Clipboard,
  IconButton,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { Trash } from "@ledgerhq/lumen-ui-react/symbols";
import { serializeAccountDescriptor } from "@domain/entity-account-descriptor";
import type { MockAccountsToolAccount } from "../../types";

type AccountRowProps = Readonly<{
  account: MockAccountsToolAccount;
  onRemove: (accountUUID: string) => void;
}>;

export function AccountRow({ account, onRemove }: AccountRowProps) {
  const serialized = serializeAccountDescriptor(account.descriptor);

  return (
    <ListItem density="compact" className="h-auto py-8">
      <ListItemLeading className="min-w-0 flex-1">
        <ListItemContent className="min-w-0 flex-1 gap-4">
          <div className="flex flex-wrap items-center gap-8">
            <Tag appearance="base" size="sm" label={account.descriptor.network} />
            <span className="body-4 font-mono text-muted">{account.descriptor.path}</span>
          </div>
          <ListItemTitle className="font-mono break-all whitespace-normal">
            {serialized}
          </ListItemTitle>
          <ListItemDescription className="font-mono break-all whitespace-normal">
            {account.accountUUID}
          </ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing className="flex items-center gap-4 shrink-0">
        <Clipboard
          value={serialized}
          render={({ Icon, handleCopy, statusLabel }) => (
            <IconButton
              icon={Icon}
              appearance="no-background"
              size="sm"
              aria-label={statusLabel}
              onClick={handleCopy}
            />
          )}
        />
        <IconButton
          icon={Trash}
          appearance="no-background"
          size="sm"
          aria-label="Remove"
          onClick={() => onRemove(account.accountUUID)}
        />
      </ListItemTrailing>
    </ListItem>
  );
}
