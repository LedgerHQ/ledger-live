import { renderHook } from "@testing-library/react";
import { useEventViewModel, type UseEventViewModelProps } from "./useEventViewModel";

function renderEventViewModel(eventProperties: Record<string, unknown>) {
  const props: UseEventViewModelProps = {
    id: 1,
    eventName: "Test Event",
    eventProperties,
    eventPropertiesWithoutExtra: eventProperties,
    date: new Date("2026-12-14T10:00:00.000Z"),
    showExtraProps: true,
  } as UseEventViewModelProps;

  return renderHook(() => useEventViewModel(props)).result.current;
}

describe("useEventViewModel", () => {
  it("keeps the details of objects nested in arrays", () => {
    const { propertiesText } = renderEventViewModel({
      routes: [{ provider: "A", amount: 5 }],
    });

    expect(propertiesText).not.toContain("[object Object]");
    expect(propertiesText).toContain('"provider": "A"');
    expect(propertiesText).toContain('"amount": 5');
  });

  it("keeps the inline format for arrays of primitives", () => {
    const { propertiesText } = renderEventViewModel({ tags: ["a", "b"] });

    expect(propertiesText).toBe("tags: [a, b]");
  });
});
