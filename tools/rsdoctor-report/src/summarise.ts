import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export interface BundleSize {
  total: number;
  gzip: number;
  initialJs: number;
}

export type BundleSizes = Record<string, BundleSize>;

interface RsdoctorAsset {
  path: string;
  size: number;
  gzipSize?: number;
  chunks: string[];
}

interface RsdoctorData {
  data: {
    chunkGraph: {
      assets: RsdoctorAsset[];
      chunks: { id: string; initial?: boolean }[];
    };
  };
}

const JS_ASSET = /\.(js|bundle|jsbundle)$/;

export function sizeOf(report: RsdoctorData): BundleSize {
  const { assets, chunks } = report.data.chunkGraph;
  const initialChunks = new Set(chunks.filter(chunk => chunk.initial).map(chunk => chunk.id));
  const isInitialJs = (asset: RsdoctorAsset) =>
    JS_ASSET.test(asset.path) && asset.chunks.some(chunk => initialChunks.has(chunk));
  return {
    total: assets.reduce((sum, asset) => sum + asset.size, 0),
    gzip: assets.reduce((sum, asset) => sum + (asset.gzipSize ?? 0), 0),
    initialJs: assets.filter(isInitialJs).reduce((sum, asset) => sum + asset.size, 0),
  };
}

/** Reads `<dir>/<bundle>/rsdoctor-data.json`, the layout the apps' `doctor` targets write. */
export function sizesIn(dir: string): BundleSizes {
  if (!existsSync(dir)) return {};
  const sizes: BundleSizes = {};
  for (const bundle of readdirSync(dir).sort()) {
    const file = path.join(dir, bundle, "rsdoctor-data.json");
    if (existsSync(file)) sizes[bundle] = sizeOf(JSON.parse(readFileSync(file, "utf8")));
  }
  return sizes;
}
