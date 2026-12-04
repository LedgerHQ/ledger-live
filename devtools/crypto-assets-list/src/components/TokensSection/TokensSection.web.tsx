import { Banner, Button, Spinner } from "@ledgerhq/lumen-ui-react";
import { copy } from "../../crypto-assets-list/copy";
import type { ListModel } from "../../crypto-assets-list/useCryptoAssetsListViewModel";
import { Section } from "../Section/Section";
import { TokenItem } from "../TokenItem/TokenItem";

export function TokensSection({ list }: Readonly<{ list: ListModel }>) {
  return (
    <Section title={`${copy.tokensTitle} (${list.count})`} description={copy.tokensDescription}>
      {list.expandedCount > 0 && (
        <Button className="self-start" appearance="gray" size="sm" onClick={list.collapseAll}>
          {copy.collapseAll}
        </Button>
      )}
      {list.error && <Banner appearance="error" title={copy.error} description={list.error} />}
      {list.isNotRead && <p className="body-3 text-muted">{copy.notRead}</p>}
      {list.isEmpty && <p className="body-3 text-muted">{copy.noTokens}</p>}
      <div className="flex flex-col">
        {list.rows.map(row => (
          <TokenItem key={row.id} row={row} />
        ))}
      </div>
      {list.isLoading && <Spinner className="self-center" size={24} aria-label={copy.loading} />}
      {list.loadMore && (
        <Button className="self-center" appearance="gray" size="sm" onClick={list.loadMore}>
          {copy.loadMore}
        </Button>
      )}
    </Section>
  );
}
