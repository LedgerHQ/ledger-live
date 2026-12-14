import BigNumber from "bignumber.js";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import type { PageHolder } from "tests/page/abstractClasses";
import type { StakePositionFigures } from "tests/page/dialog/stakePosition.dialog";
import type { ActiveSolanaStakePosition } from "tests/utils/stakePositionUtils";

// Matched by path, since the build bakes in the Earn host.
const STAKES_URL = "**/v3/stakes";

/** The part of a `/v3/stakes` row of a Solana stake that the details show. */
type ObservedStake = {
  status: string;
  currency: string;
  protocol_name?: string;
  staked_balance?: string;
  rewards?: { currency: string; total?: string }[];
  interest?: { type: string; value: string };
  details: { stake_account: string; deposited_balance?: string };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStake(value: unknown): value is ObservedStake {
  return (
    isRecord(value) && isRecord(value.details) && typeof value.details.stake_account === "string"
  );
}

/** The row of the position in an answer of the backend, if it holds it. */
function stakeOf(answer: unknown, { positionId }: ActiveSolanaStakePosition) {
  const rows: unknown[] = isRecord(answer) && Array.isArray(answer.data) ? answer.data : [];
  return rows.flatMap(row => {
    const stake = isRecord(row) ? row.stake : undefined;
    return isStake(stake) && stake.details.stake_account === positionId ? [stake] : [];
  })[0];
}

/**
 * What the dialog must show for the row the backend sent, formatted as the app does. A figure the
 * backend did not send is left out: its row is hidden, nothing falls back to the chain
 * (`features/flow/stake-position/README.md`).
 */
function figuresOf(
  stake: ObservedStake,
  position: ActiveSolanaStakePosition,
): StakePositionFigures {
  const { unit, locale } = position;
  const format = (baseUnits: string) =>
    formatCurrencyUnit(unit, new BigNumber(baseUnits), { showCode: true, locale });
  const { staked_balance, interest, protocol_name, details } = stake;
  const rewards = stake.rewards?.find(({ currency }) => currency === stake.currency)?.total;
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (stake.status !== "activated") {
    throw new Error(`The backend reports the position as ${stake.status}, not activated`);
  }
  return {
    totalRewards: rewards === undefined ? undefined : format(rewards),
    currentBalance: staked_balance === undefined ? undefined : format(staked_balance),
    initialDeposit:
      details.deposited_balance === undefined ? undefined : format(details.deposited_balance),
    // A zero rate hides the row (`SHOWS_ZERO_RATE` of the stake position package).
    apyBadge:
      interest && Number(interest.value) !== 0
        ? `${percent.format(Number(interest.value))} ${interest.type}`
        : undefined,
    status: "Active",
    validatorName: protocol_name,
  };
}

export type EarnPositionsObservation = {
  /**
   * What the dialog must show, from the latest answer the app got: a stale answer makes the dialog
   * read again, so the expected figures follow it. Throws until the app has read the position.
   */
  figures: () => StakePositionFigures;
  /** Stops failing the reads: the next ones reach the backend. */
  recover: () => void;
};

type ObserveOptions = {
  /** Fails every read, retries included, until `recover`. */
  isFailing?: boolean;
};

/**
 * Lets the reads of the position reach the real Earn backend and keeps the row it answers, so the
 * test asserts what the dialog shows against what the backend returned. With `isFailing`, the reads
 * answer 500 until `recover`: the only answer the test makes up.
 */
export async function observeEarnPositions(
  pageHolder: PageHolder,
  position: ActiveSolanaStakePosition,
  options: ObserveOptions = {},
): Promise<EarnPositionsObservation> {
  let isFailing = options.isFailing ?? false;
  let observed: ObservedStake | undefined;

  await pageHolder.getPage().route(STAKES_URL, async route => {
    if (isFailing) {
      await route.fulfill({
        status: 500,
        headers: { "Access-Control-Allow-Origin": "*" },
        json: { message: "Internal Server Error" },
      });
      return;
    }
    const response = await route.fetch();
    observed = stakeOf(await response.json().catch(() => undefined), position) ?? observed;
    await route.fulfill({ response });
  });

  return {
    figures: () => {
      if (observed === undefined) {
        throw new Error("The backend has not answered with the stake account of the position yet");
      }
      return figuresOf(observed, position);
    },
    recover: () => {
      isFailing = false;
    },
  };
}
