import { AccountDataSourceIdSchema, accountDataReceived } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { initialAccountStakingState } from "./schema";
import { mockAccountStaking, mockAccountStakingPosition } from "./schema.mock";
import { mockAccountStakingState } from "./slice.mock";
import accountStakingReducer, {
  selectAccountStaking,
  selectAccountStakingPositions,
  selectAccountStakingSummary,
} from "./slice";

const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());
const sourceId = AccountDataSourceIdSchema.parse("coin-module");

describe("accountStakingSlice", () => {
  it("returns the initial state on an unknown action", () => {
    expect(accountStakingReducer(undefined, { type: "" })).toEqual(initialAccountStakingState);
  });

  it("stores staking data received for an account", () => {
    const data = mockAccountStaking();
    const state = accountStakingReducer(
      initialAccountStakingState,
      accountDataReceived({
        kind: "staking",
        accountUUID,
        queryKey: "",
        data,
        sourceId,
        readAt: 1,
        requestId: "req-1",
        append: false,
        revision: 1,
      }),
    );

    expect(selectAccountStaking({ accountStaking: state }, accountUUID)).toEqual(data);
    expect(selectAccountStakingPositions({ accountStaking: state }, accountUUID)).toEqual(
      data.positions,
    );
  });

  it("summarizes standard positions by state", () => {
    const state = mockAccountStakingState({
      [accountUUID]: mockAccountStaking({
        positions: [
          mockAccountStakingPosition({
            id: "active-1",
            state: "active",
            amount: "100",
            pendingRewards: "5",
          }),
          mockAccountStakingPosition({
            id: "activating-1",
            state: "activating",
            amount: "40",
            pendingRewards: "0",
          }),
          mockAccountStakingPosition({
            id: "deactivating-1",
            state: "deactivating",
            amount: "30",
            pendingRewards: "2",
          }),
          mockAccountStakingPosition({
            id: "withdrawable-1",
            state: "withdrawable",
            amount: "20",
            pendingRewards: "0",
          }),
          mockAccountStakingPosition({
            id: "inactive-1",
            state: "inactive",
            amount: "10",
            pendingRewards: "0",
          }),
        ],
      }),
    });

    expect(selectAccountStakingSummary({ accountStaking: state }, accountUUID)).toEqual({
      delegated: "140",
      activating: "40",
      unbonding: "30",
      withdrawable: "20",
      inactive: "10",
      pendingRewards: "7",
    });
  });

  it("summarizes per-position sub-amounts (Solana-style stake accounts)", () => {
    const state = mockAccountStakingState({
      [accountUUID]: mockAccountStaking({
        positions: [
          mockAccountStakingPosition({
            id: "stake-acc-1",
            state: "active",
            amount: "100",
            activeAmount: "70",
            inactiveAmount: "30",
            withdrawableAmount: "15",
            pendingRewards: "0",
          }),
        ],
      }),
    });

    expect(selectAccountStakingSummary({ accountStaking: state }, accountUUID)).toEqual({
      delegated: "100",
      activating: "0",
      unbonding: "0",
      withdrawable: "15",
      inactive: "30",
      pendingRewards: "0",
    });
  });
});
