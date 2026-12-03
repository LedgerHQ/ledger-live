import BigNumber from "bignumber.js";
import { expect, type Request } from "@playwright/test";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import {
  buildSolanaStake,
  buildStakesV3Response,
  buildValidatorsSummary,
  type EarnStakeId,
} from "@ledgerhq/live-e2e-shared/earnPositions";
import type { PageHolder } from "tests/page/abstractClasses";
import type { StakePositionFigures } from "tests/page/dialog/stakePosition.dialog";
import { fulfillNetworkRoute } from "tests/utils/networkUtils";
import type { ActiveSolanaStakePosition } from "tests/utils/stakePositionUtils";

// Matched by path, since the build bakes in the Earn host. The coin module reads the validators
// summary from another host for its validator list, and the mocked entries suit it too. The dialog
// does not read it: the rate it shows is the `interest` of the stake row.
const STAKES_URL = "**/v3/stakes";
const VALIDATORS_SUMMARY_URL = "**/figment/solana/validators_summary";

const VALIDATOR_NAME = "E2E mocked validator";
/** The rate of the position, shown by the dialog. */
const POSITION_APY = 0.0781;
const POSITION_APY_BADGE = "7.81% APY";
/** The rate of the validator in the summary. It differs from the one above on purpose: the dialog must not show it. */
const VALIDATOR_SUMMARY_APY = 0.0912;
// The figures of the backend are chosen apart from one another, and none of them is the amount the chain
// delegates. `features/flow/stake-position/README.md` takes every figure of the details from the backend and
// forbids a deposit built from the balance and the rewards: a dialog that read its balance from the chain, or
// derived its deposit, would show a figure these tests do not expect.
/** The rewards are a twentieth of the delegated amount. */
const REWARDS_DIVISOR = 20;
/** The backend balance is a tenth above the delegated amount. */
const BALANCE_SURPLUS_DIVISOR = 10;
/** The initial deposit is a quarter below the delegated amount: not the balance minus the rewards either. */
const DEPOSIT_SHORTFALL_DIVISOR = 4;

type RouteStakesOptions = {
  position: ActiveSolanaStakePosition;
  isFailing: () => boolean;
};

function amountsOf({ amount }: ActiveSolanaStakePosition) {
  const delegated = new BigNumber(amount);
  return {
    balance: delegated.plus(delegated.idiv(BALANCE_SURPLUS_DIVISOR)).toFixed(),
    deposited: delegated.minus(delegated.idiv(DEPOSIT_SHORTFALL_DIVISOR)).toFixed(),
    rewards: delegated.idiv(REWARDS_DIVISOR).toFixed(),
  };
}

function figuresOf(position: ActiveSolanaStakePosition): StakePositionFigures {
  const { balance, deposited, rewards } = amountsOf(position);
  const format = (baseUnits: string) =>
    formatCurrencyUnit(position.unit, new BigNumber(baseUnits), { showCode: true });
  const figures = {
    totalRewards: format(rewards),
    currentBalance: format(balance),
    initialDeposit: format(deposited),
  };
  // What a dialog that took a figure from the wrong source would show instead: the chain amount, or a deposit
  // of the balance minus the rewards. The sources are told apart only while all of these read differently, so
  // a stake too small for that fails here rather than weakening the test.
  const wrongSources = [
    format(position.amount),
    format(new BigNumber(balance).minus(rewards).toFixed()),
  ];
  const readings = [...Object.values(figures), ...wrongSources];
  if (new Set(readings).size !== readings.length) {
    throw new Error(
      `The mocked figures read the same once formatted (${readings.join(", ")}): the stake of ` +
        "the seed is too small for the test to tell the backend figures from their wrong sources.",
    );
  }
  return {
    ...figures,
    apyBadge: POSITION_APY_BADGE,
    status: "Active",
    validatorName: VALIDATOR_NAME,
  };
}

const isStakeId = (value: unknown): value is EarnStakeId =>
  typeof value === "object" &&
  value !== null &&
  "network" in value &&
  typeof value.network === "string" &&
  "address" in value &&
  typeof value.address === "string";

/** One row per requested address, like the backend: the position for its owner, none otherwise. */
function stakesAnswerFor(request: Request, position: ActiveSolanaStakePosition) {
  const body: unknown = request.postDataJSON();
  const stake = buildSolanaStake({
    stakeAccount: position.positionId,
    validatorAddress: position.validatorAddress,
    validatorName: VALIDATOR_NAME,
    status: "activated",
    apy: POSITION_APY,
    ...amountsOf(position),
  });
  return buildStakesV3Response(
    (Array.isArray(body) ? body.filter(isStakeId) : [])
      .filter(
        ({ network, address }) => network === position.network && address === position.ownerAddress,
      )
      .map(({ network, address }) => ({ id: { network, address }, stake })),
  );
}

async function routeStakes(pageHolder: PageHolder, options: RouteStakesOptions) {
  const { position, isFailing } = options;
  await fulfillNetworkRoute(pageHolder, {
    url: STAKES_URL,
    respond: request =>
      isFailing()
        ? { status: 500, json: { message: "Internal Server Error" } }
        : { status: 200, json: stakesAnswerFor(request, position) },
  });
}

export type ValidatorsSummaryMock = {
  /**
   * Fails unless the app has read the summary from this mock. The coin module caches the list it reads,
   * so a read that happened before the route existed would have kept the live rate: the check that the
   * dialog ignores the rate of the summary means something only once the served rate was the one read.
   */
  expectServed: () => Promise<void>;
};

/**
 * Serves the validator list that the coin module reads, with the validator of the position as the only
 * entry. The dialog ignores it, so its rate differs from the one of the position on purpose. Register it
 * before the account page opens: its delegations ask for the list on mount and the coin module caches it.
 */
export async function mockSolanaValidatorsSummary(
  pageHolder: PageHolder,
  position: ActiveSolanaStakePosition,
): Promise<ValidatorsSummaryMock> {
  const summary = buildValidatorsSummary([
    { voteAccount: position.validatorAddress, apy: VALIDATOR_SUMMARY_APY, name: VALIDATOR_NAME },
  ]);
  let served = 0;
  await fulfillNetworkRoute(pageHolder, {
    url: VALIDATORS_SUMMARY_URL,
    respond: () => {
      served += 1;
      return { status: 200, json: summary };
    },
  });
  return {
    expectServed: () =>
      expect
        .poll(() => served, { message: "The app never read the validators summary from the mock" })
        .toBeGreaterThan(0),
  };
}

/** Serves the position with its own rate, and returns the figures the details then show. */
export async function mockEarnPositions(
  pageHolder: PageHolder,
  position: ActiveSolanaStakePosition,
) {
  const validatorsSummary = await mockSolanaValidatorsSummary(pageHolder, position);
  await routeStakes(pageHolder, { position, isFailing: () => false });
  return { figures: figuresOf(position), validatorsSummary };
}

/** Like `mockEarnPositions`, but every `/v3/stakes` read, retries included, fails until `recover`. */
export async function mockEarnPositionsFailure(
  pageHolder: PageHolder,
  position: ActiveSolanaStakePosition,
) {
  let isFailing = true;
  const validatorsSummary = await mockSolanaValidatorsSummary(pageHolder, position);
  await routeStakes(pageHolder, { position, isFailing: () => isFailing });
  return {
    figures: figuresOf(position),
    validatorsSummary,
    recover: () => {
      isFailing = false;
    },
  };
}
