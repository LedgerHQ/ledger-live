import React, { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Button, Divider, Subheader } from "@ledgerhq/lumen-ui-react";
import type { CreateLocalManifestViewProps, FieldHandlers } from "../../types";
import FormFieldInput from "../FormFieldInput";
import SectionTitle from "../SectionTitle";

type DappSectionProps = Pick<
  CreateLocalManifestViewProps,
  "dappFields" | "networks" | "canRemoveNetwork" | "onAddNetwork" | "onRemoveNetwork"
> &
  FieldHandlers;

const DappSection = ({
  dappFields,
  networks,
  canRemoveNetwork,
  onAddNetwork,
  onRemoveNetwork,
  ...handlers
}: DappSectionProps) => {
  const { t } = useTranslation();

  return (
    <>
      <Divider />
      <SectionTitle>ETH Dapp</SectionTitle>
      {dappFields.map(field => (
        <FormFieldInput key={field.path} field={field} {...handlers} />
      ))}
      {networks.map(network => (
        <Fragment key={network.title}>
          <SectionTitle>{network.title}</SectionTitle>
          {network.fields.map(field => (
            <FormFieldInput key={field.path} field={field} {...handlers} />
          ))}
        </Fragment>
      ))}
      <Subheader className="flex-row justify-center gap-8">
        <Button type="button" size="sm" appearance="accent" onClick={onAddNetwork}>
          {t("settings.developer.createLocalAppModal.addNetwork")}
        </Button>
        <Button
          type="button"
          size="sm"
          appearance="red"
          disabled={!canRemoveNetwork}
          onClick={onRemoveNetwork}
        >
          {t("settings.developer.createLocalAppModal.removeNetwork")}
        </Button>
      </Subheader>
    </>
  );
};

export default DappSection;
