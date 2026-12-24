import React from "react";
import { useTranslation } from "~/context/Locale";
import { Operation } from "@ledgerhq/types-live";
import Section from "./Section";

const INTERNAL_EXTRA_KEYS = new Set(["inputRefs", "accountModule"]);

type Props = {
  operation: Operation;
};
export default function OperationDetailsExtra({ operation }: Props) {
  const { t } = useTranslation();

  // Safety type checks
  return operation.extra &&
    typeof operation.extra === "object" &&
    !Array.isArray(operation.extra) ? (
    <>
      {Object.entries(operation.extra as object)
        .filter(([key]) => !INTERNAL_EXTRA_KEYS.has(key))
        .map(([key, value]) => (
          <Section title={t(`operationDetails.extra.${key}`)} value={String(value)} key={key} />
        ))}
    </>
  ) : (
    <></>
  );
}
