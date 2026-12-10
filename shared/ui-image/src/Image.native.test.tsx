import React from "react";
import { render } from "@testing-library/react-native";
import { Image as ExpoImage } from "expo-image";
import { Image } from "./Image";

jest.mock("expo-image", () => ({
  Image: jest.fn(() => null),
}));

const mockedExpoImage = jest.mocked(ExpoImage);

function lastExpoImageProps() {
  return mockedExpoImage.mock.calls.at(-1)?.[0];
}

describe("Image", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should pass the uri and the style when the source is remote", () => {
    const source = { uri: "https://example.com/hero.png" };
    const style = { width: 120, height: 80 };

    render(<Image source={source} style={style} resizeMode="cover" />);

    expect(lastExpoImageProps()).toEqual(expect.objectContaining({ source, style }));
  });

  it("should pass the asset id untouched when the source is a bundled image", () => {
    render(<Image source={42} resizeMode="cover" />);

    expect(lastExpoImageProps()?.source).toBe(42);
  });

  it("should fill its box and crop the overflow when resizeMode is cover", () => {
    render(<Image source={42} resizeMode="cover" />);

    expect(lastExpoImageProps()?.contentFit).toBe("cover");
  });

  it("should fit the whole image in its box when resizeMode is contain", () => {
    render(<Image source={42} resizeMode="contain" />);

    expect(lastExpoImageProps()?.contentFit).toBe("contain");
  });

  it("should load at normal priority when no priority is given", () => {
    render(<Image source={42} resizeMode="cover" />);

    expect(lastExpoImageProps()?.priority).toBe("normal");
  });

  it("should load at high priority when priority is high", () => {
    render(<Image source={42} resizeMode="cover" priority="high" />);

    expect(lastExpoImageProps()?.priority).toBe("high");
  });

  it("should keep the image in the memory and disk caches when it loads", () => {
    render(<Image source={{ uri: "https://example.com/hero.png" }} resizeMode="cover" />);

    expect(lastExpoImageProps()?.cachePolicy).toBe("memory-disk");
  });

  it("should show the image without a transition or placeholder when it loads", () => {
    render(<Image source={{ uri: "https://example.com/hero.png" }} resizeMode="cover" />);

    expect(lastExpoImageProps()?.transition).toBeNull();
    expect(lastExpoImageProps()?.placeholder).toBeUndefined();
  });
});
