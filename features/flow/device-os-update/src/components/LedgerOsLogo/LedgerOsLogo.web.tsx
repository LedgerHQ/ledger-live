import React, { useId } from "react";

const GLYPHS_PATH =
  "M37.1442 40V30.862H38.7995V38.6123H42.8242V40H37.1442ZM44.1353 40V30.862H50.0786V32.2496H45.7907V34.7305H49.7707V36.1181H45.7907V38.6123H50.1143V40H44.1353ZM54.7383 40H51.6418V30.862H54.8008C57.5226 30.862 59.1735 32.5754 59.1735 35.4221C59.1735 38.2777 57.5226 40 54.7383 40ZM53.2971 38.5677H54.658C56.5633 38.5677 57.5315 37.5236 57.5315 35.4221C57.5315 33.3294 56.5633 32.2943 54.7071 32.2943H53.2971V38.5677ZM66.7424 33.7801C66.4479 32.8118 65.6983 32.2229 64.5962 32.2229C63.1194 32.2229 62.053 33.3651 62.053 35.4221C62.053 37.4924 63.1015 38.6391 64.6319 38.6391C66.0062 38.6391 66.8763 37.8137 66.9031 36.5108H64.797V35.2168H68.5049V36.3144C68.5049 38.6703 66.8852 40.1249 64.623 40.1249C62.102 40.1249 60.3887 38.3312 60.3887 35.4399C60.3887 32.495 62.1823 30.737 64.5739 30.737C66.5952 30.737 68.1479 31.9864 68.429 33.7801H66.7424ZM69.98 40V30.862H75.9232V32.2496H71.6353V34.7305H75.6154V36.1181H71.6353V38.6123H75.9589V40H69.98ZM77.4864 40V30.862H80.9132C83.0103 30.862 84.1347 32.0399 84.1347 33.7845C84.1347 35.025 83.568 35.9441 82.4927 36.3769L84.4694 40H82.6221L80.8284 36.6536H79.1418V40H77.4864ZM79.1418 35.2793H80.6678C81.8948 35.2793 82.4481 34.7572 82.4481 33.7845C82.4481 32.8118 81.8948 32.2452 80.6589 32.2452H79.1418V35.2793ZM61.461 62.8393C61.461 71.994 55.8741 77.3872 48.4481 77.3872C41.0082 77.3872 35.4352 71.9802 35.4352 62.8393C35.4352 53.6847 41.0082 48.2915 48.4481 48.2915C55.8741 48.2915 61.461 53.6847 61.461 62.8393ZM56.3028 62.8393C56.3028 56.3951 53.0669 52.8965 48.4481 52.8965C43.8431 52.8965 40.5934 56.3951 40.5934 62.8393C40.5934 69.2835 43.8431 72.7822 48.4481 72.7822C53.0669 72.7822 56.3028 69.2835 56.3028 62.8393ZM80.5346 56.4643C80.2718 54.0581 78.2528 52.6337 75.1967 52.6337C71.9884 52.6337 70.08 54.1964 70.0662 56.326C70.0385 58.6907 72.5554 59.6726 74.8786 60.2257L77.5337 60.8895C81.793 61.899 85.8448 64.1392 85.8586 69.0485C85.8448 74.0406 81.9036 77.4287 75.1137 77.4287C68.5174 77.4287 64.3272 74.2619 64.1198 68.6336H69.1673C69.3747 71.6068 71.8639 73.045 75.0722 73.045C78.4188 73.045 80.7143 71.427 80.7282 69.007C80.7143 66.8082 78.6953 65.854 75.6392 65.0796L72.4171 64.2499C67.7568 63.0468 64.8666 60.7097 64.8666 56.6441C64.8527 51.638 69.3194 48.2915 75.2658 48.2915C81.2951 48.2915 85.3746 51.6795 85.4714 56.4643H80.5346Z";

const TILE_SIZE = 88;
const TILE_OFFSET_X = 16;
const TILE_OFFSET_Y = 10;
const TILE_RADIUS = 20;
const BORDER_WIDTH = 1.5;
const INNER_SIZE = TILE_SIZE - 2 * BORDER_WIDTH;

const BORDER_STOPS = [
  { color: "#FFFFFF", offset: 0, opacity: 0.05 },
  { color: "#FFFFFF", offset: 0.495192, opacity: 0.025 },
  { color: "#FFFFFF", offset: 1, opacity: 0.095 },
];
const TILE_STOPS = [
  { color: "#171717", offset: 0 },
  { color: "#000000", offset: 1 },
];

const dropShadowStyle = { filter: "drop-shadow(0 6px 16px rgba(0, 0, 0, 0.45))" };

export function LedgerOsLogo() {
  const id = useId();
  const borderId = `${id}-border`;
  const tileId = `${id}-tile`;
  const glyphsId = `${id}-glyphs`;

  return (
    <svg
      width={TILE_SIZE}
      height={TILE_SIZE}
      viewBox={`${TILE_OFFSET_X} ${TILE_OFFSET_Y} ${TILE_SIZE} ${TILE_SIZE}`}
      fill="none"
      style={dropShadowStyle}
      aria-hidden="true"
      data-testid="os-update-ledger-os-logo"
    >
      <defs>
        <linearGradient id={borderId} x1="0" y1="0" x2="1" y2="1">
          {BORDER_STOPS.map(({ color, offset, opacity }) => (
            <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
          ))}
        </linearGradient>
        <linearGradient id={tileId} x1="0" y1="0" x2="1" y2="1">
          {TILE_STOPS.map(({ color, offset }) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient
          id={glyphsId}
          x1="43"
          y1="32.5492"
          x2="76.5"
          y2="79.5492"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#999999" />
        </linearGradient>
      </defs>
      <rect
        x={TILE_OFFSET_X}
        y={TILE_OFFSET_Y}
        width={TILE_SIZE}
        height={TILE_SIZE}
        rx={TILE_RADIUS}
        fill={`url(#${borderId})`}
      />
      <rect
        x={TILE_OFFSET_X + BORDER_WIDTH}
        y={TILE_OFFSET_Y + BORDER_WIDTH}
        width={INNER_SIZE}
        height={INNER_SIZE}
        rx={TILE_RADIUS - BORDER_WIDTH}
        fill={`url(#${tileId})`}
      />
      <path d={GLYPHS_PATH} fill={`url(#${glyphsId})`} />
    </svg>
  );
}
