import React from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import {
  Button,
  Checkbox,
  ListItem,
  ListItemContent,
  ListItemContentRow,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { useTranslation } from "@shared/i18n";
import type {
  AddAccountFoundRow,
  AddAccountNetworkIcon,
  AddAccountViewProps,
} from "./AddAccountView.types";

const ACCOUNT_CARD =
  "h-72 shrink-0 bg-surface px-16 hover:bg-surface-hover active:bg-surface-pressed";

export function AddAccountView({
  intro,
  visible,
  scanning,
  scanningBackground,
  title,
  sections,
  networkIcon,
  notice,
  continueLabel,
  canContinue,
  busy,
  onToggle,
  onEditName,
  onContinue,
}: AddAccountViewProps) {
  if (intro) return <intro.Component onAllow={intro.onAllow} onCancel={intro.onCancel} />;
  if (scanning) {
    return (
      <section className="flex min-h-0 flex-1 flex-col gap-24" data-testid="add-account-scanning">
        {scanningBackground}
        <header className="flex flex-col gap-8">
          <h2 className="heading-4-semi-bold text-base">{scanning.title}</h2>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-12 overflow-y-auto [scrollbar-width:none]">
          {scanning.sections.map(section => (
            <React.Fragment key={section.id}>
              <p className="body-2 text-muted">{section.title}</p>
              {section.rows.map(row => (
                <ListItem
                  key={row.accountUUID}
                  className={ACCOUNT_CARD}
                  data-testid={`add-account-found-${row.accountUUID}`}
                >
                  <AccountSummary row={row} networkIcon={scanning.networkIcon} />
                  <ListItemTrailing className="gap-12">
                    <AccountAmounts row={row} />
                    <Checkbox className="pointer-events-none" checked tabIndex={-1} aria-hidden />
                  </ListItemTrailing>
                </ListItem>
              ))}
            </React.Fragment>
          ))}
        </div>
        <footer className="flex flex-col gap-8 pb-24">
          <Button
            appearance="gray"
            size="lg"
            isFull
            onClick={scanning.onStop}
            data-testid="add-account-stop"
          >
            {scanning.stopLabel}
          </Button>
        </footer>
      </section>
    );
  }
  if (!visible) return null;
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-24" data-testid="add-account-selection">
      <header className="flex flex-col gap-8">
        <h2 className="heading-4-semi-bold text-base">{title}</h2>
        {notice ? <p className="body-2 text-muted">{notice}</p> : null}
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-12 overflow-y-auto [scrollbar-width:none]">
        {sections.map(section => (
          <React.Fragment key={section.id}>
            <p className="body-2 text-muted">{section.title}</p>
            {section.rows.map(row => (
              <ListItem
                key={row.accountUUID}
                className={ACCOUNT_CARD}
                aria-pressed={row.selected}
                onClick={() => onToggle(row.accountUUID)}
                data-testid={`add-account-row-${row.accountUUID}`}
              >
                <AccountSummary row={row} networkIcon={networkIcon} />
                <ListItemTrailing className="gap-12">
                  <AccountAmounts row={row} />
                  {onEditName ? (
                    <EditNameButton
                      testID={`add-account-edit-name-${row.accountUUID}`}
                      onEditName={() => onEditName(row.accountUUID)}
                    />
                  ) : null}
                  <Checkbox
                    className="pointer-events-none"
                    checked={row.selected}
                    tabIndex={-1}
                    aria-hidden
                  />
                </ListItemTrailing>
              </ListItem>
            ))}
          </React.Fragment>
        ))}
      </div>
      <footer className="flex flex-col gap-8 pb-24">
        <Button
          appearance="base"
          size="lg"
          isFull
          onClick={onContinue}
          disabled={!canContinue || busy}
          data-testid="add-account-continue"
        >
          {continueLabel}
        </Button>
      </footer>
    </section>
  );
}

function AccountSummary({
  row,
  networkIcon,
}: Readonly<{ row: AddAccountFoundRow; networkIcon: AddAccountNetworkIcon }>) {
  return (
    <ListItemLeading>
      <ListItemContent>
        <ListItemContentRow>
          <ListItemTitle>{row.name}</ListItemTitle>
          {row.tag ? (
            <Tag size="sm" appearance="gray" label={row.tag} className="uppercase" />
          ) : null}
        </ListItemContentRow>
        {row.address ? (
          <ListItemDescription className="flex items-center gap-4">
            {row.address}
            <CryptoIcon
              ledgerId={networkIcon.ledgerId}
              ticker={networkIcon.ticker}
              size={20}
              shape="circle"
            />
          </ListItemDescription>
        ) : null}
      </ListItemContent>
    </ListItemLeading>
  );
}

function AccountAmounts({ row }: Readonly<{ row: AddAccountFoundRow }>) {
  if (!row.amount) return null;
  return (
    <ListItemContent className="items-end">
      {row.countervalue ? <ListItemTitle>{row.countervalue}</ListItemTitle> : null}
      <ListItemDescription>{row.amount}</ListItemDescription>
    </ListItemContent>
  );
}

function EditNameButton({
  testID,
  onEditName,
}: Readonly<{ testID: string; onEditName: () => void }>) {
  const { t } = useTranslation();
  return (
    <Button
      appearance="transparent"
      size="sm"
      data-testid={testID}
      onClick={event => {
        event.stopPropagation();
        onEditName();
      }}
    >
      {t("addAccount.flow.editName")}
    </Button>
  );
}
