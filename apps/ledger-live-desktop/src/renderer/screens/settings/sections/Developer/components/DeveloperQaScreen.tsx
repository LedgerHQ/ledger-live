import React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";

type DeveloperQaScreenProps = Readonly<{
  title: string;
  testId?: string;
  children: React.ReactNode;
}>;

/** A QA page of the legacy Developer settings: Back to the page it was opened from, its title, then the tool. */
export function DeveloperQaScreen({ title, testId, children }: DeveloperQaScreenProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-0 flex-1 flex-col p-8 pb-16" data-testid={testId}>
      <header className="mb-14 grid grid-cols-[1fr_auto_1fr] items-center py-6">
        <div className="flex min-w-0 justify-start">
          <Button
            size="sm"
            appearance="no-background"
            onClick={() => navigate(-1)}
            icon={ArrowLeft}
          >
            {t("common.back")}
          </Button>
        </div>
        <span className="heading-2-semi-bold max-w-[min(100vw-8rem,34rem)] text-center text-base">
          {title}
        </span>
        <div aria-hidden className="min-w-0" />
      </header>
      {children}
    </div>
  );
}
