import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useNotificationIndicator } from "LLD/components/TopBar/hooks/useNotificationIndicator";
import { useUserAvatarViewModel } from "../useUserAvatarViewModel";
import type { UserAvatarProps, UserAvatarViewProps } from "../types";

jest.mock("LLD/components/TopBar/hooks/useNotificationIndicator");

const DEFAULT_AVATAR_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/black/user.png";
const CHOSEN_AVATAR_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/yellow/beer.png";

const mockedUseNotificationIndicator = jest.mocked(useNotificationIndicator);

const mockNotificationIndicator = (totalNotifCount: number) =>
  mockedUseNotificationIndicator.mockReturnValue({
    totalNotifCount,
    tooltip: "",
    onClick: jest.fn(),
    icon: Object.assign(jest.fn(), { displayName: "MockIcon" }),
    isInteractive: true,
  });

type TestCase = {
  name: string;
  notifCount: number;
  props?: UserAvatarProps;
  expected: UserAvatarViewProps;
};

const cases: TestCase[] = [
  {
    name: "hides when there are no unseen notifications",
    notifCount: 0,
    expected: { avatarUrl: DEFAULT_AVATAR_URL, showNotification: false, unseenCount: 0 },
  },
  {
    name: "auto-shows when there are unseen notifications",
    notifCount: 2,
    expected: { avatarUrl: DEFAULT_AVATAR_URL, showNotification: true, unseenCount: 2 },
  },
  {
    name: "is force-hidden when showNotification=false",
    notifCount: 4,
    props: { showNotification: false },
    expected: { avatarUrl: DEFAULT_AVATAR_URL, showNotification: false, unseenCount: 0 },
  },
];

describe("useUserAvatarViewModel", () => {
  it.each(cases)("$name", ({ notifCount, props = {}, expected }) => {
    mockNotificationIndicator(notifCount);

    const { result } = renderHook(() => useUserAvatarViewModel(props));

    expect(result.current).toEqual(expected);
  });

  it("uses the avatar chosen by the user when the avatar flag is on", () => {
    mockNotificationIndicator(0);

    const { result } = renderHook(() => useUserAvatarViewModel({}), {
      initialState: {
        avatar: mockAvatar({ icon: "beer", color: "yellow" }),
        ...withFlagOverrides({ avatar: { enabled: true } }),
      },
    });

    expect(result.current.avatarUrl).toBe(CHOSEN_AVATAR_URL);
  });
});
