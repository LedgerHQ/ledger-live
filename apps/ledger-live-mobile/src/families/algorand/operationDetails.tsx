import React from "react";
import { useTranslation } from "~/context/Locale";
import Section from "~/screens/OperationDetails/Section";
import { AlgorandOperation } from "@ledgerhq/live-common/families/algorand/types";

type Props = {
  operation: AlgorandOperation;
};

function OperationDetailsExtra({ operation }: Props) {
  const { t } = useTranslation();
  return (
    <>
      {operation.extra.assetId && (
        <Section title={t("operationDetails.extra.assetId")} value={operation.extra.assetId} />
      )}
      {operation.extra.memo && (
        <Section title={t("operationDetails.extra.memo")} value={operation.extra.memo} />
      )}
    </>
  );
}

export default {
  OperationDetailsExtra,
};
