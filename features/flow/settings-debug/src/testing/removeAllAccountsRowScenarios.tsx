import React from "react";
import { RemoveAllAccountsRow } from "../components/RemoveAllAccountsRow/RemoveAllAccountsRow";
import { I18nWrapper } from "./i18nWrapper";

export type RemoveAllAccountsRowTestDriver = Readonly<{
  platform: string;
  render: (ui: React.ReactElement) => void;
  press: (testID: string) => Promise<void>;
  pressButton: (testID: string, label: string) => Promise<void>;
}>;

const ROW = "settings-debug-remove-all-accounts";

export function describeRemoveAllAccountsRow({
  platform,
  render,
  press,
  pressButton,
}: RemoveAllAccountsRowTestDriver) {
  async function confirmWith(action: "remove" | "cancel") {
    const removeAllAccounts = jest.fn();
    render(
      <I18nWrapper>
        <RemoveAllAccountsRow removeAllAccounts={removeAllAccounts} />
      </I18nWrapper>,
    );
    await pressButton(ROW, "Remove");
    await press(`${ROW}-confirm-${action}`);
    return removeAllAccounts;
  }

  describe(`RemoveAllAccountsRow on ${platform}`, () => {
    it("removes the accounts once confirmed", async () => {
      expect(await confirmWith("remove")).toHaveBeenCalledTimes(1);
    });

    it("keeps the accounts when cancelled", async () => {
      expect(await confirmWith("cancel")).not.toHaveBeenCalled();
    });
  });
}
