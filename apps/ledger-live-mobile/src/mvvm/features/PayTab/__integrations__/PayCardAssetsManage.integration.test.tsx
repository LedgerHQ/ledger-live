import { fireEvent, screen, waitFor } from "@tests/test-renderer";
import { server, http, HttpResponse } from "@tests/server";
import {
  mockPayCardStatus,
  mockPayCardUser,
} from "@domain/api-card-management/mock/card-onboarding-status";
import { mockPayCardCashback } from "@domain/api-card-management/mock/card-cashback";
import { mockPayCardTransactions } from "@domain/api-card-management/mock/card-transactions";
import {
  mockPayCardInternalWallets,
  mockPayCardLinkedWallets,
} from "@domain/api-card-management/mock/card-wallets";
import { renderPayTabWithCardApi } from "./shared";

const LINKED_WALLETS = 2;

type PrioritiesRequest = Readonly<{
  wallets: readonly Readonly<{ addressId: number; priority: number }>[];
}>;

describe("Pay Card assets manage integration", () => {
  let prioritiesRequests: PrioritiesRequest[];

  beforeEach(() => {
    prioritiesRequests = [];
    server.use(
      http.get(/\/v1\/card\/status$/, () => HttpResponse.json(mockPayCardStatus())),
      http.get(/\/v1\/user$/, () => HttpResponse.json(mockPayCardUser(true))),
      http.get(/\/v1\/card\/transactions$/, () => HttpResponse.json(mockPayCardTransactions())),
      http.get(/\/v1\/card\/cashback$/, () => HttpResponse.json(mockPayCardCashback())),
      http.get(/\/v1\/wallet\/internal$/, () =>
        HttpResponse.json(mockPayCardInternalWallets(true).slice(0, LINKED_WALLETS)),
      ),
      http.get(/\/v1\/wallet\/internal\/card_linked$/, () =>
        HttpResponse.json(mockPayCardLinkedWallets().slice(0, LINKED_WALLETS)),
      ),
      http.put(/\/v1\/wallet\/internal\/card_linked\/priority$/, async ({ request }) => {
        prioritiesRequests.push((await request.json()) as PrioritiesRequest);
        return HttpResponse.json({ success: true });
      }),
    );
  });

  it("should list every linked wallet with a drag handle in the manage sheet", async () => {
    const { user } = renderPayTabWithCardApi();

    await user.press(await screen.findByLabelText("Details"));
    await user.press(await screen.findByText("Manage"));

    expect(await screen.findAllByTestId(/^card-asset-reorder-handle-/)).toHaveLength(
      LINKED_WALLETS,
    );
  });

  it("should save the new charging order when a wallet is moved up from its handle", async () => {
    const [firstWallet, secondWallet] = mockPayCardInternalWallets(true);
    const { user } = renderPayTabWithCardApi();

    await user.press(await screen.findByLabelText("Details"));
    await user.press(await screen.findByText("Manage"));
    const handles = await screen.findAllByTestId(/^card-asset-reorder-handle-/);
    const movedHandleTestId = handles[1].props.testID;

    fireEvent(handles[1], "accessibilityAction", { nativeEvent: { actionName: "decrement" } });

    await waitFor(() => expect(prioritiesRequests).toHaveLength(1));
    expect(prioritiesRequests[0].wallets).toEqual([
      { addressId: secondWallet.addressId, priority: 1 },
      { addressId: firstWallet.addressId, priority: 2 },
    ]);
    await waitFor(() =>
      expect(
        screen.getAllByTestId(/^card-asset-reorder-handle-/).map(handle => handle.props.testID),
      ).toEqual([movedHandleTestId, handles[0].props.testID]),
    );
  });
});
