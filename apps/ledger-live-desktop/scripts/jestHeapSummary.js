const fs = require("fs");

const [logFile, label] = process.argv.slice(2);
const rows = fs
  .readFileSync(logFile, "utf8")
  .trim()
  .split("\n")
  .map(line => {
    const [pid, files, beforeGc, afterGc, gcMs, cpuMs, wallMs, testPath] = line.split(" ");
    return {
      pid,
      files: Number(files),
      beforeGc: Number(beforeGc),
      afterGc: afterGc === "-" ? null : Number(afterGc),
      gcMs: Number(gcMs),
      cpuMs: Number(cpuMs),
      wallMs: Number(wallMs),
      testPath,
    };
  });

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
const bucketOf = files => Math.min(Math.floor((files - 1) / 10) * 10 + 1, 121);
const byWorker = new Map();
for (const row of rows) byWorker.set(row.pid, [...(byWorker.get(row.pid) ?? []), row]);
const filesPerWorker = [...byWorker.values()].map(list => list.length).sort((a, b) => a - b);

const buckets = new Map();
for (const row of rows) {
  const bucket = bucketOf(row.files);
  buckets.set(bucket, [...(buckets.get(bucket) ?? []), row]);
}
const sum = (list, key) => list.reduce((total, row) => total + row[key], 0);

console.log(
  `jest-heap-${label} workers=${byWorker.size} files=${rows.length} files-per-worker min/median/max=${filesPerWorker[0]}/${median(filesPerWorker)}/${filesPerWorker[filesPerWorker.length - 1]} max-before-gc=${Math.max(...rows.map(row => row.beforeGc))}MB total gc=${Math.round(sum(rows, "gcMs") / 1000)}s cpu=${Math.round(sum(rows, "cpuMs") / 1000)}s`,
);
console.log(
  `jest-heap-${label} position: files | after-gc median MB | per file median gc ms, cpu ms, wall ms | bucket gc share of cpu`,
);
for (const bucket of [...buckets.keys()].sort((a, b) => a - b)) {
  const list = buckets.get(bucket);
  const afterGc = list.filter(row => row.afterGc !== null).map(row => row.afterGc);
  console.log(
    `jest-heap-${label} ${bucket}+: n=${list.length} | ${afterGc.length ? median(afterGc) : "-"} | gc ${median(list.map(row => row.gcMs))}, cpu ${median(list.map(row => row.cpuMs))}, wall ${median(list.map(row => row.wallMs))} | ${Math.round((100 * sum(list, "gcMs")) / sum(list, "cpuMs"))}%`,
  );
}

const topByCpu = [...rows].sort((a, b) => b.cpuMs - a.cpuMs).slice(0, 15);
console.log(
  `jest-heap-${label} top files by cpu: cpu ms, wall ms, heap before gc MB, position, path`,
);
for (const row of topByCpu) {
  console.log(
    `jest-heap-${label} top ${row.cpuMs} ${row.wallMs} ${row.beforeGc} #${row.files} ${row.testPath}`,
  );
}
