import React from "react";
import { useTranslation } from "~/context/Locale";
import Section from "~/screens/OperationDetails/Section";
import { AlgorandOperation } from "@ledgerhq/live-common/families/algorand/types";
import { formatMemo } from "@ledgerhq/live-common/families/algorand/ui";

type Props = {
  operation: AlgorandOperation;
};

function OperationDetailsExtra({ operation }: Readonly<Props>) {
  const { t } = useTranslation();
  const memo = formatMemo(operation);

  return (
    <>
      {operation.extra.assetId && (
        <Section title={t("operationDetails.extra.assetId")} value={operation.extra.assetId} />
      )}
      {memo && <Section title={t("operationDetails.extra.memo")} value={memo} />}
    </>
  );
}

export default {
  OperationDetailsExtra,
};
