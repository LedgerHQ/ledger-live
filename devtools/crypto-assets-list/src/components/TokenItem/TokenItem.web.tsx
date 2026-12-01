import {
  Button,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { copy } from "../../crypto-assets-list/copy";
import type { TokenRow } from "../../crypto-assets-list/useCryptoAssetsListViewModel";

export function TokenItem({ row }: Readonly<{ row: TokenRow }>) {
  return (
    <div className="flex flex-col">
      <ListItem onClick={row.toggle} aria-expanded={row.isExpanded}>
        <ListItemLeading>
          <ListItemContent>
            <ListItemTitle>{row.name}</ListItemTitle>
            <ListItemDescription>{row.ticker}</ListItemDescription>
          </ListItemContent>
        </ListItemLeading>
        <ListItemTrailing>
          <div className="flex items-center gap-8">
            {row.delisted && <Tag appearance="error" size="sm" label={copy.delisted} />}
            <Button
              appearance="gray"
              size="sm"
              onClick={event => {
                event.stopPropagation();
                row.copyId();
              }}
            >
              {copy.copy}
            </Button>
          </div>
        </ListItemTrailing>
      </ListItem>
      {row.isExpanded && (
        <div className="flex flex-col gap-8 px-16 pb-12">
          {row.details.map(detail => (
            <div key={detail.label} className="flex flex-col gap-2">
              <span className="body-3-semi-bold text-base">{detail.label}</span>
              <span className="body-3 break-all whitespace-pre-line text-muted">
                {detail.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
