import { useMemo } from "react";
import { APPROVED_STATES } from "@ledgerhq/live-common/braze/localEligibility";
import { useBraze } from "LLD/features/DynamicContent/components/BrazeProvider";
import { LocationContentCard } from "~/types/dynamicContent";
import { useBrazeToolsLabels } from "../../useBrazeToolsLabels";
import { useTextForm } from "../useTextForm";
import { cardId, inspectCardStatus } from "./inspectCardStatus";
import type { EligibilityInspectViewProps } from "./EligibilityInspectView";

export function useEligibilityInspectViewModel(): EligibilityInspectViewProps {
  const { modal } = useBrazeToolsLabels();
  const { lastFetchedCards, eligibilityEvaluations, eligibilityContext, injectDebugContentCard } =
    useBraze();
  const { values, field } = useTextForm({
    title: "Debug eligibility card",
    location: LocationContentCard.Portfolio as string,
    requiredStates: "hasStax",
  });

  const evaluationById = useMemo(
    () => new Map(eligibilityEvaluations.map(evaluation => [evaluation.id, evaluation])),
    [eligibilityEvaluations],
  );
  const fetchedCards = lastFetchedCards ?? [];
  const isEvaluated = (id: string) => id !== "" && evaluationById.has(id);
  const countEvaluations = (eligible: boolean) =>
    eligibilityEvaluations.filter(({ result }) => result.eligible === eligible).length;

  const none = modal("inspect.none");

  const cards = fetchedCards.map((card, index) => {
    const id = cardId(card);
    const evaluation = id ? evaluationById.get(id) : undefined;
    const status = inspectCardStatus(id, evaluation);
    const extras = "extras" in card ? card.extras : undefined;
    const title =
      extras && typeof extras === "object" && "title" in extras
        ? String(extras.title ?? id)
        : id || modal("inspect.missingId");
    const statusText = {
      blocked: () =>
        modal("inspect.blockedBy", {
          blockedBy: status.kind === "blocked" ? status.blockedBy : "",
          reason: status.kind === "blocked" ? status.reason : "",
        }),
      eligible: () => modal("inspect.eligibleStatus"),
      "missing-id": () => modal("inspect.missingIdStatus"),
      unevaluated: () => modal("inspect.unevaluatedStatus"),
    }[status.kind]();
    return {
      key: id || `missing-id-${index}`,
      title,
      idLine: `id: ${id || none}`,
      requiredStatesLine: `${modal("inspect.requiredStates")}: ${
        evaluation?.requiredStates.length ? evaluation.requiredStates.join("; ") : none
      }`,
      status: { tone: status.kind, text: statusText },
    };
  });

  return {
    snapshot: {
      title: modal("inspect.snapshot"),
      rows: APPROVED_STATES.map(state => ({
        state,
        enabled: Boolean(eligibilityContext[state]),
        text: modal(eligibilityContext[state] ? "inspect.yes" : "inspect.no"),
      })),
    },
    funnel: {
      title: modal("inspect.funnel"),
      lines: [
        modal("inspect.fetched", { count: fetchedCards.length }),
        modal("inspect.removedEligibility", { count: countEvaluations(false) }),
        modal("inspect.eligible", { count: countEvaluations(true) }),
        modal("inspect.unevaluated", {
          count: fetchedCards.filter(card => !isEvaluated(cardId(card))).length,
        }),
      ],
    },
    inject: {
      title: modal("inspect.injectTitle"),
      fields: [
        field("title", modal("fields.title"), "Title"),
        field("location", modal("inspect.location"), LocationContentCard.Portfolio),
        field("requiredStates", modal("inspect.requiredStates"), "hasStax"),
      ],
      buttonLabel: modal("inspect.inject"),
      onInject: () =>
        injectDebugContentCard({
          extras: {
            title: values.title,
            location: values.location,
            ...(values.requiredStates.trim()
              ? { requiredStates: values.requiredStates.trim() }
              : {}),
          },
        }),
    },
    cardsSection: {
      title: modal("inspect.cards"),
      emptyText: fetchedCards.length === 0 ? modal("inspect.empty") : undefined,
      cards,
    },
  };
}
