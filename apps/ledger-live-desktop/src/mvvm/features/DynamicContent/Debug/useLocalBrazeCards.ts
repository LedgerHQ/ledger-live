import { useDispatch, useSelector } from "LLD/hooks/redux";
import {
  setPortfolioCards,
  setBottomPortfolioCards,
  setActionCards,
  setNotificationsCards,
  setLocalCategoryCards,
  addLocalContentCards,
} from "~/renderer/actions/dynamicContent";
import {
  portfolioContentCardSelector,
  bottomPortfolioContentCardSelector,
  actionContentCardSelector,
  notificationsContentCardSelector,
} from "~/renderer/reducers/dynamicContent";
import {
  PortfolioContentCard,
  ActionContentCard,
  NotificationContentCard,
  LocationContentCard,
} from "~/types/dynamicContent";
import {
  buildDefaultHardwareCarouselValues,
  buildHardwareCarouselDebugCards,
  DEBUG_CARD_PREFIX,
  HARDWARE_CAROUSEL_SAMPLE_PRODUCTS,
  type HardwareCarouselBuilderValues,
} from "./hardwareCarouselDebug";

type CardInputBase = Readonly<{
  title: string;
  description: string;
  order?: number;
}>;

export type PortfolioCardInput = CardInputBase &
  Readonly<{
    image: string;
    url?: string;
    cta?: string;
    tag?: string;
    picto?: string;
    path?: string;
    icon?: string;
    image_background?: string;
  }>;

export type ActionCardInput = CardInputBase &
  Readonly<{
    image: string;
    mainCta: string;
    link: string;
    secondaryCta: string;
    icon?: string;
    image_background?: string;
  }>;

export type NotificationCardInput = CardInputBase &
  Readonly<{
    cta: string;
    url?: string;
    path?: string;
  }>;

const withValue = <Key extends string>(key: Key, value?: string): Partial<Record<Key, string>> =>
  value ? ({ [key]: value } as Record<Key, string>) : {};

const buildPortfolioCard = (
  {
    title,
    description,
    image,
    order,
    url,
    cta,
    tag,
    picto,
    path,
    icon,
    image_background,
  }: PortfolioCardInput,
  location: PortfolioContentCard["location"],
): PortfolioContentCard => ({
  id: String(Date.now()),
  title,
  description,
  location,
  image,
  created: new Date(),
  order,
  isMock: true,
  ...withValue("url", url),
  ...withValue("cta", cta),
  ...withValue("tag", tag),
  ...withValue("picto", picto),
  ...withValue("path", path),
  ...withValue("icon", icon),
  ...withValue("image_background", image_background),
});

const buildActionCard = ({
  title,
  description,
  image,
  mainCta,
  link,
  secondaryCta,
  order,
  icon,
  image_background,
}: ActionCardInput): ActionContentCard => ({
  id: String(Date.now()),
  title,
  description,
  location: LocationContentCard.Action,
  image,
  mainCta,
  link,
  secondaryCta,
  created: new Date(),
  order,
  isMock: true,
  ...withValue("icon", icon),
  ...withValue("image_background", image_background),
});

const buildNotificationCard = ({
  title,
  description,
  cta,
  url,
  path,
  order,
}: NotificationCardInput): NotificationContentCard => ({
  id: String(Date.now()),
  title,
  description,
  location: LocationContentCard.NotificationCenter,
  cta,
  viewed: false,
  ...withValue("url", url),
  ...withValue("path", path),
  created: new Date(),
  order,
  isMock: true,
});

export const useLocalBrazeCards = () => {
  const dispatch = useDispatch();

  const portfolioCards = useSelector(portfolioContentCardSelector);
  const bottomPortfolioCards = useSelector(bottomPortfolioContentCardSelector);
  const actionCards = useSelector(actionContentCardSelector);
  const notificationCards = useSelector(notificationsContentCardSelector);

  const addLocalPortfolioCard = (input: PortfolioCardInput) =>
    dispatch(
      setPortfolioCards([
        ...portfolioCards,
        buildPortfolioCard(input, LocationContentCard.Portfolio),
      ]),
    );

  const addLocalBottomPortfolioCard = (input: PortfolioCardInput) =>
    dispatch(
      setBottomPortfolioCards([
        ...bottomPortfolioCards,
        buildPortfolioCard(input, LocationContentCard.BottomPortfolio),
      ]),
    );

  const addLocalActionCard = (input: ActionCardInput) =>
    dispatch(setActionCards([...actionCards, buildActionCard(input)]));

  const addLocalNotificationCard = (input: NotificationCardInput) =>
    dispatch(setNotificationsCards([...notificationCards, buildNotificationCard(input)]));

  const addHardwareCarouselCard = (values: HardwareCarouselBuilderValues, cardId: string) => {
    const { category, card } = buildHardwareCarouselDebugCards(values, cardId);
    dispatch(addLocalContentCards({ category, cards: [card] }));
  };

  const addLocalHardwareCarouselCard = (values: HardwareCarouselBuilderValues) =>
    addHardwareCarouselCard(values, `${DEBUG_CARD_PREFIX}-top-wallet-hardware-${Date.now()}`);

  const seedHardwareCarouselSample = () => {
    const baseTimestamp = Date.now();
    HARDWARE_CAROUSEL_SAMPLE_PRODUCTS.forEach((sample, index) => {
      addHardwareCarouselCard(
        {
          ...buildDefaultHardwareCarouselValues(),
          categoryTitle: "Touchscreen offers",
          productTitle: sample.productTitle,
          subDescription: sample.subDescription,
          tag: sample.tag,
          mediaUrl: sample.mediaUrl,
          link: sample.link,
          order: String(index),
        },
        `${DEBUG_CARD_PREFIX}-top-wallet-hardware-${baseTimestamp}-${index}`,
      );
    });
  };

  const dismissLocalCards = () => {
    dispatch(setPortfolioCards([]));
    dispatch(setBottomPortfolioCards([]));
    dispatch(setActionCards([]));
    dispatch(setNotificationsCards([]));
    dispatch(setLocalCategoryCards({ categories: [], childCards: [] }));
  };

  return {
    addLocalPortfolioCard,
    addLocalBottomPortfolioCard,
    addLocalActionCard,
    addLocalNotificationCard,
    addLocalHardwareCarouselCard,
    seedHardwareCarouselSample,
    dismissLocalCards,
  };
};
