import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { stakeProgramsToEarnParam } from "@ledgerhq/live-common/earn/stakePrograms/index";
import { importState } from "@shared/feature-flags";
import type { FeatureFlagsState, Features } from "@shared/feature-flags";
import {
  act,
  customRenderHookWithLiveAppProvider as renderHook,
  withFlagOverrides,
} from "@tests/test-renderer";
import useEarnLiveAppModalContentViewModel from "LLM/features/LiveAppModal/useEarnLiveAppModalContentViewModel";
import type { EarnLiveAppModalContentViewModel } from "LLM/features/LiveAppModal/useEarnLiveAppModalContentViewModel";
import { useStake } from "./useStake";
import { useVersionedStakePrograms } from "./useVersionedStakePrograms";

type StakePrograms = Features["stakePrograms"];
type Redirect = NonNullable<NonNullable<StakePrograms["params"]>["redirects"]>[string];
type VersionEntry = NonNullable<NonNullable<StakePrograms["params"]>["versions"]>[number];
type SolStakingValue = NonNullable<Parameters<typeof withFlagOverrides>[0]["ptxEarnSolStaking"]>;

type SolStaking = SolStakingValue | "not set" | "restored without a value";

const PLACEHOLDER_APP_VERSION = "50.0.0";

const SPL_TOKEN = "solana/spl/epjfwdd5aufqssqem2qn1xzybapc8g4weggkzwytdt1v"; // gitleaks:allow
const LIST = ["solana", "ethereum", "tezos"];

const SOLANA_ON_EARN: Redirect = {
  platform: "earn",
  name: "Earn",
  queryParams: { intent: "deposit", cryptoAssetId: "solana" },
};
const FORCED_DEPOSIT = { ...SOLANA_ON_EARN, opensEarnWithoutManifest: true };
const SOLANA_ON_STAKEKIT: Redirect = { platform: "stakekit", name: "StakeKit" };
const OTHER_REDIRECTS: Record<string, Redirect> = {
  ethereum: { platform: "earn", name: "Earn", queryParams: { ethDepositCohort: "cohort-a" } },
  tron: { platform: "stakekit", name: "StakeKit", queryParams: { yieldId: "tron-native-staking" } },
  [SPL_TOKEN]: { platform: "earn", name: "Earn", queryParams: { intent: "deposit" } },
};

function stakePrograms(
  redirects: Record<string, Redirect>,
  { versions, enabled = true }: { versions?: VersionEntry[]; enabled?: boolean } = {},
): StakePrograms {
  return { enabled, params: { list: LIST, redirects, ...(versions && { versions }) } };
}

function entry(redirects: Record<string, Redirect>): VersionEntry {
  return { mobile_version: `>=${PLACEHOLDER_APP_VERSION}`, redirects };
}

const ENABLED: Array<[string, SolStaking]> = [
  ["enabled", { enabled: true }],
  ["enabled, with the account page param off", { enabled: true, params: { accountPage: false } }],
];
const NOT_ENABLED: Array<[string, SolStaking]> = [
  ["disabled", { enabled: false }],
  [
    "disabled, with the rest of its value set",
    {
      enabled: false,
      params: {
        accountPage: true,
        validators: [{ voteAccount: "ExampleVoteAccountA11111111111111111111111" }],
      },
    },
  ],
  ["not set", "not set"],
  ["restored without a value", "restored without a value"],
];

function withoutValueOf(
  flagId: "ptxEarnSolStaking" | "stakePrograms",
  state: FeatureFlagsState,
): FeatureFlagsState {
  const resolved = Object.fromEntries(
    Object.entries(state.resolved).filter(([id]) => id !== flagId),
  ) as Features;
  return { ...state, resolved };
}

function renderWith<Result>(
  hook: () => Result,
  { programs, solStaking }: { programs?: StakePrograms; solStaking: SolStaking },
) {
  const solStakingOverride =
    typeof solStaking === "object" ? { ptxEarnSolStaking: solStaking } : {};
  const rendered = renderHook(hook, {
    overrideInitialState: withFlagOverrides({
      ...(programs && { stakePrograms: programs }),
      ...solStakingOverride,
    }),
  });
  if (solStaking === "restored without a value") {
    act(() => {
      rendered.store.dispatch(
        importState(withoutValueOf("ptxEarnSolStaking", rendered.store.getState().featureFlags)),
      );
    });
  }
  return rendered;
}

function renderPrograms(programs: StakePrograms, solStaking: SolStaking) {
  return renderWith(() => useVersionedStakePrograms(), { programs, solStaking });
}

function jsonInput(
  extraInputs: EarnLiveAppModalContentViewModel["extraInputs"],
  name: string,
): unknown {
  const value = extraInputs?.[name];
  if (typeof value !== "string") {
    throw new Error(`the Earn live app gets no ${name} input`);
  }
  return JSON.parse(value);
}

describe("useVersionedStakePrograms (mobile) and the redirect of SOL to Earn", () => {
  beforeEach(() => {
    LiveConfig.setAppinfo({ appVersion: PLACEHOLDER_APP_VERSION });
  });

  afterEach(() => {
    LiveConfig.setAppinfo({});
  });

  describe.each(ENABLED)("while ptxEarnSolStaking is %s", (_state, solStaking) => {
    it("serves the redirect of SOL to Earn with the others, and SOL in the native list", () => {
      const { result } = renderPrograms(
        stakePrograms({ solana: SOLANA_ON_EARN, ...OTHER_REDIRECTS }),
        solStaking,
      );

      expect(result.current).toEqual({
        enabled: true,
        params: { list: LIST, redirects: { solana: FORCED_DEPOSIT, ...OTHER_REDIRECTS } },
      });
    });

    it.each<[string, StakePrograms]>([
      ["has no redirect of SOL", stakePrograms(OTHER_REDIRECTS)],
      ["sends SOL to a partner", stakePrograms({ solana: SOLANA_ON_STAKEKIT, ...OTHER_REDIRECTS })],
      [
        "sends SOL to a partner in a versioned entry",
        stakePrograms(OTHER_REDIRECTS, { versions: [entry({ solana: SOLANA_ON_STAKEKIT })] }),
      ],
    ])("sends SOL to the Earn deposit when the config %s", (_config, programs) => {
      const { result } = renderPrograms(programs, solStaking);

      expect(result.current?.params?.redirects).toEqual({
        solana: FORCED_DEPOSIT,
        ...OTHER_REDIRECTS,
      });
    });

    it.each(["earn", "earn-stg", "earn-prd-eks", "earn-stg-eks"])(
      "keeps the %s manifest of a redirect of SOL, and opens its deposit",
      platform => {
        const configured = {
          platform,
          name: "Earn",
          queryParams: { yieldId: "solana-native-staking" },
        } as unknown as Redirect;

        const { result } = renderPrograms(stakePrograms({ solana: configured }), solStaking);

        expect(result.current?.params?.redirects).toEqual({
          solana: {
            ...configured,
            queryParams: {
              yieldId: "solana-native-staking",
              intent: "deposit",
              cryptoAssetId: "solana",
            },
            opensEarnWithoutManifest: true,
          },
        });
      },
    );
  });

  describe.each(NOT_ENABLED)("while ptxEarnSolStaking is %s", (_state, solStaking) => {
    it("leaves the redirect of SOL to Earn out, and nothing else", () => {
      const { result } = renderPrograms(
        stakePrograms({ solana: SOLANA_ON_EARN, ...OTHER_REDIRECTS }),
        solStaking,
      );

      expect(result.current).toEqual({
        enabled: true,
        params: { list: LIST, redirects: OTHER_REDIRECTS },
      });
    });

    it("keeps SOL in the list of natively staked currencies", () => {
      const { result } = renderPrograms(stakePrograms({ solana: SOLANA_ON_EARN }), solStaking);

      expect(result.current?.params?.list).toEqual(LIST);
      expect(result.current?.params?.list).toContain("solana");
    });

    it("keeps a redirect of SOL to another platform", () => {
      const { result } = renderPrograms(
        stakePrograms({ solana: SOLANA_ON_STAKEKIT, ...OTHER_REDIRECTS }),
        solStaking,
      );

      expect(result.current?.params?.redirects).toEqual({
        solana: SOLANA_ON_STAKEKIT,
        ...OTHER_REDIRECTS,
      });
    });

    it("serves a flag that has no redirect of SOL as it is", () => {
      const { result } = renderPrograms(stakePrograms(OTHER_REDIRECTS), solStaking);

      expect(result.current).toEqual({
        enabled: true,
        params: { list: LIST, redirects: OTHER_REDIRECTS },
      });
    });

    it("keeps the state of the stake programs flag itself", () => {
      const { result } = renderPrograms(
        stakePrograms({ solana: SOLANA_ON_EARN }, { enabled: false }),
        solStaking,
      );

      expect(result.current?.enabled).toBe(false);
    });

    describe("with versioned redirects, which apply first", () => {
      it("leaves out the redirect of SOL to Earn that a versioned entry adds", () => {
        const { result } = renderPrograms(
          stakePrograms(OTHER_REDIRECTS, { versions: [entry({ solana: SOLANA_ON_EARN })] }),
          solStaking,
        );

        expect(result.current?.params?.redirects).toEqual(OTHER_REDIRECTS);
      });

      it("keeps the redirect of another platform that a versioned entry sets in place of Earn", () => {
        const { result } = renderPrograms(
          stakePrograms(
            { solana: SOLANA_ON_EARN, ...OTHER_REDIRECTS },
            { versions: [entry({ solana: SOLANA_ON_STAKEKIT })] },
          ),
          solStaking,
        );

        expect(result.current?.params?.redirects).toEqual({
          solana: SOLANA_ON_STAKEKIT,
          ...OTHER_REDIRECTS,
        });
      });

      it("leaves out the redirect of SOL to Earn of the top level when no entry applies", () => {
        const notThisRelease: VersionEntry = {
          mobile_version: ">=51.0.0",
          redirects: { solana: SOLANA_ON_STAKEKIT },
        };
        const { result } = renderPrograms(
          stakePrograms(
            { solana: SOLANA_ON_EARN, ...OTHER_REDIRECTS },
            { versions: [notThisRelease] },
          ),
          solStaking,
        );

        expect(result.current?.params?.redirects).toEqual(OTHER_REDIRECTS);
      });
    });

    it("returns the same object while nothing it depends on changes", () => {
      const { result, rerender } = renderPrograms(
        stakePrograms({ solana: SOLANA_ON_EARN }),
        solStaking,
      );
      const first = result.current;

      rerender({});

      expect(result.current).toBe(first);
    });

    it("stays null when the app has no value for the stake programs", () => {
      const { result, store } = renderPrograms(stakePrograms({}), solStaking);

      act(() => {
        store.dispatch(importState(withoutValueOf("stakePrograms", store.getState().featureFlags)));
      });

      expect(result.current).toBeNull();
    });
  });

  it("serves a null set of stake programs as null with the flag enabled too", () => {
    const { result, store } = renderPrograms(stakePrograms({}), { enabled: true });

    act(() => {
      store.dispatch(importState(withoutValueOf("stakePrograms", store.getState().featureFlags)));
    });

    expect(result.current).toBeNull();
  });

  it("follows the flag while the app runs", () => {
    const { result, store } = renderPrograms(stakePrograms({ solana: SOLANA_ON_EARN }), {
      enabled: false,
    });
    const setFlag = (value: Features["ptxEarnSolStaking"]) =>
      act(() => {
        const { featureFlags } = store.getState();
        store.dispatch(
          importState({
            ...featureFlags,
            resolved: { ...featureFlags.resolved, ptxEarnSolStaking: value },
          }),
        );
      });
    expect(result.current?.params?.redirects).toEqual({});

    setFlag({ enabled: true });
    expect(result.current?.params?.redirects).toEqual({ solana: FORCED_DEPOSIT });

    setFlag({ enabled: false });
    expect(result.current?.params?.redirects).toEqual({});
  });

  describe("what the entries of the app and the Earn live app get from it", () => {
    const programs = stakePrograms({ solana: SOLANA_ON_EARN, ...OTHER_REDIRECTS });

    describe.each(NOT_ENABLED)("while ptxEarnSolStaking is %s", (_state, solStaking) => {
      it("leaves SOL to its native staking: no partner app, still natively staked", () => {
        const { result } = renderWith(() => useStake(), { programs, solStaking });

        expect(result.current.getCanStakeUsingPlatformApp("solana")).toBe(false);
        expect(result.current.getCanStakeUsingLedgerLive("solana")).toBe(true);
        expect(result.current.getCanStakeCurrency("solana")).toBe(true);
        expect(result.current.partnerSupportedAssets).not.toContain("solana");
        expect(result.current.partnerSupportedAssets).toEqual(Object.keys(OTHER_REDIRECTS));
      });

      it("builds no stake program param for SOL, and the other currencies keep theirs", () => {
        const { result } = renderWith(() => useEarnLiveAppModalContentViewModel(), {
          programs,
          solStaking,
        });
        const { extraInputs } = result.current;

        expect(jsonInput(extraInputs, "stakeProgramsParam")).toEqual({
          ethereum: "earn",
          tron: "stakekit",
          [SPL_TOKEN]: "earn",
        });
        expect(jsonInput(extraInputs, "stakeCurrenciesParam")).toEqual(LIST);
      });

      it("hands the Earn live app no redirect of SOL", () => {
        const { result } = renderPrograms(programs, solStaking);

        const { stakeProgramsParam } = stakeProgramsToEarnParam(result.current);

        expect(stakeProgramsParam).not.toHaveProperty("solana");
      });
    });

    describe.each(ENABLED)("while ptxEarnSolStaking is %s", (_state, solStaking) => {
      it("sends SOL to the partner app next to its native staking", () => {
        const { result } = renderWith(() => useStake(), { programs, solStaking });

        expect(result.current.getCanStakeUsingPlatformApp("solana")).toBe(true);
        expect(result.current.getCanStakeUsingLedgerLive("solana")).toBe(true);
        expect(result.current.partnerSupportedAssets).toContain("solana");
      });

      it("builds the stake program param of SOL for the Earn live app", () => {
        const { result } = renderWith(() => useEarnLiveAppModalContentViewModel(), {
          programs,
          solStaking,
        });

        expect(jsonInput(result.current.extraInputs, "stakeProgramsParam")).toEqual({
          solana: "earn",
          ethereum: "earn",
          tron: "stakekit",
          [SPL_TOKEN]: "earn",
        });
      });
    });
  });
});
