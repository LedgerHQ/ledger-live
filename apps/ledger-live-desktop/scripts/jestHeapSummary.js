const fs = require("fs");

const [logFile, label] = process.argv.slice(2);
const rows = fs
  .readFileSync(logFile, "utf8")
  .trim()
  .split("\n")
  .map(line => {
    const [pid, files, beforeGc, afterGc] = line.split(" ");
    return {
      pid,
      files: Number(files),
      beforeGc: Number(beforeGc),
      afterGc: afterGc === "-" ? null : Number(afterGc),
    };
  });

const byWorker = new Map();
for (const row of rows) byWorker.set(row.pid, [...(byWorker.get(row.pid) ?? []), row]);
const filesPerWorker = [...byWorker.values()].map(list => list.length).sort((a, b) => a - b);
const median = values => values[Math.floor(values.length / 2)];
const afterGcByPosition = new Map();
for (const row of rows) {
  if (row.afterGc === null) continue;
  const bucket = Math.min(Math.floor((row.files - 1) / 10) * 10 + 1, 91);
  afterGcByPosition.set(bucket, [...(afterGcByPosition.get(bucket) ?? []), row.afterGc]);
}
const positions = [...afterGcByPosition.keys()]
  .sort((a, b) => a - b)
  .map(bucket => {
    const values = afterGcByPosition.get(bucket).sort((a, b) => a - b);
    return `${bucket}:${median(values)}/${values[values.length - 1]}MB(n=${values.length})`;
  });

console.log(
  `jest-heap-${label} workers=${byWorker.size} files=${rows.length} files-per-worker min/median/max=${filesPerWorker[0]}/${median(filesPerWorker)}/${filesPerWorker[filesPerWorker.length - 1]} max-before-gc=${Math.max(...rows.map(row => row.beforeGc))}MB`,
);
console.log(
  `jest-heap-${label} after-gc median/max by file position in worker: ${positions.join(" ")}`,
);
