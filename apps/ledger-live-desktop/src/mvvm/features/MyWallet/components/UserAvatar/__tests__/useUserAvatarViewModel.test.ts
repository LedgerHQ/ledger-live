import { renderHook, withFlagOverrides } from "tests/testSetup";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { CHOSEN_AVATAR_TEST_URL, DEFAULT_AVATAR_TEST_URL } from "@features/platform-avatar/testing";
import { useNotificationIndicator } from "LLD/components/TopBar/hooks/useNotificationIndicator";
import { useUserAvatarViewModel } from "../useUserAvatarViewModel";
import type { UserAvatarProps, UserAvatarViewProps } from "../types";

jest.mock("LLD/components/TopBar/hooks/useNotificationIndicator");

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
    expected: { avatarUrl: DEFAULT_AVATAR_TEST_URL, showNotification: false, unseenCount: 0 },
  },
  {
    name: "auto-shows when there are unseen notifications",
    notifCount: 2,
    expected: { avatarUrl: DEFAULT_AVATAR_TEST_URL, showNotification: true, unseenCount: 2 },
  },
  {
    name: "is force-hidden when showNotification=false",
    notifCount: 4,
    props: { showNotification: false },
    expected: { avatarUrl: DEFAULT_AVATAR_TEST_URL, showNotification: false, unseenCount: 0 },
  },
];

describe("useUserAvatarViewModel", () => {
  it.each(cases)("$name", ({ notifCount, props = {}, expected }) => {
    mockNotificationIndicator(notifCount);

    const { result } = renderHook(() => useUserAvatarViewModel(props));

    expect(result.current).toEqual(expected);
  });

  describe("avatarUrl", () => {
    beforeEach(() => mockNotificationIndicator(0));

    it("is the chosen avatar when the avatar flag is on", () => {
      const { result } = renderHook(() => useUserAvatarViewModel({}), {
        initialState: { avatar: mockAvatar(), ...withFlagOverrides({ avatar: { enabled: true } }) },
      });

      expect(result.current.avatarUrl).toBe(CHOSEN_AVATAR_TEST_URL);
    });

    it("is the default avatar when the avatar flag is off", () => {
      const { result } = renderHook(() => useUserAvatarViewModel({}), {
        initialState: {
          avatar: mockAvatar(),
          ...withFlagOverrides({ avatar: { enabled: false } }),
        },
      });

      expect(result.current.avatarUrl).toBe(DEFAULT_AVATAR_TEST_URL);
    });
  });
});
