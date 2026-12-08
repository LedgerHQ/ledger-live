import { selectLiveOperations } from "./liveOperations";

const HOUR = 60 * 60 * 1000;
const EXPIRY = 2 * HOUR;
const NOW = Date.parse("2026-12-08T12:00:00Z");
const RUNS = 2000;

type Op = { hash: string; date: string; blockHeight: number | null; extra: { inputs: string[] } };
type Scenario = {
  operations: Op[];
  reportedHashes: Set<string>;
  accountSpentOutpoints: Set<string>;
};
type History = Scenario & { liveHashes: Set<string> };

/** Seeded (mulberry32) so a failing seed replays. */
const makeRandom = (seed: number) => {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    chance: (p: number) => next() < p,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: T[]): T => items[Math.floor(next() * items.length)],
    shuffle: <T>(items: T[]): T[] => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
};

/** Any graph, including ones no mempool can produce. */
function generateAnyGraph(seed: number): Scenario {
  const random = makeRandom(seed);
  const operations: Op[] = [];
  const confirmedOutputs = ["funding-a-0", "funding-b-0", "funding-c-0"];
  const allOutputs = [...confirmedOutputs, "unknown-parent-0"];
  const spentByConfirmed = new Set<string>();
  const reportedHashes = new Set<string>();
  const accountSpentOutpoints = new Set<string>();
  let height = 80;
  const txCount = random.int(2, 7);

  for (let i = 0; i < txCount; i++) {
    const hash = `tx${i}`;
    const confirmed = random.chance(0.3);
    const source = confirmed
      ? confirmedOutputs.filter(outpoint => !spentByConfirmed.has(outpoint))
      : allOutputs;
    if (source.length === 0) continue;
    const inputs = [
      ...new Set([random.pick(source), ...(random.chance(0.4) ? [random.pick(source)] : [])]),
    ];
    if (confirmed) inputs.forEach(input => spentByConfirmed.add(input));
    inputs.filter(() => random.chance(0.7)).forEach(input => accountSpentOutpoints.add(input));
    if (random.chance(0.8)) reportedHashes.add(hash);

    operations.push({
      hash,
      date: new Date(NOW - (txCount - i) * random.int(10, 90) * 60 * 1000).toISOString(),
      blockHeight: confirmed ? height++ : null,
      extra: { inputs },
    });
    allOutputs.push(`${hash}-0`, `${hash}-1`);
    if (confirmed) confirmedOutputs.push(`${hash}-0`, `${hash}-1`);
  }
  ["funding-a", "funding-b", "funding-c"].forEach(hash => reportedHashes.add(hash));
  return { operations, reportedHashes, accountSpentOutpoints };
}

/** Sends, BIP125 replacements and confirmations, with dead txs the explorer still reports. */
function generateMempoolHistory(seed: number): History {
  const random = makeRandom(seed);
  const operations: Op[] = [];
  const live = new Set<string>();
  const confirmed = new Set(["funding-a", "funding-b", "funding-c", "funding-d"]);
  const inputsOf = new Map<string, string[]>();
  const steps = random.int(2, 9);
  let height = 80;
  let dateMs = NOW - random.int(3, 6) * HOUR;

  const isSpentByLive = (outpoint: string) =>
    [...live].some(hash => inputsOf.get(hash)?.includes(outpoint));
  const unspentOutputs = (fromConfirmedOnly: boolean) =>
    [...(fromConfirmedOnly ? confirmed : new Set([...confirmed, ...live]))]
      .flatMap(hash => (hash.startsWith("funding") ? [`${hash}-0`] : [`${hash}-0`, `${hash}-1`]))
      .filter(outpoint => !isSpentByLive(outpoint));
  const evict = (hash: string) => {
    if (!live.delete(hash)) return;
    [...live]
      .filter(child => inputsOf.get(child)?.some(input => parentOf(input) === hash))
      .forEach(evict);
  };
  const broadcast = (inputs: string[]) => {
    const hash = `tx${operations.length}`;
    inputsOf.set(hash, inputs);
    live.add(hash);
    operations.push({
      hash,
      date: new Date(dateMs).toISOString(),
      blockHeight: null,
      extra: { inputs },
    });
  };

  for (let step = 0; step < steps; step++) {
    dateMs += random.int(5, 50) * 60 * 1000;
    const pendingLive = [...live].filter(hash => !confirmed.has(hash));
    const action = random.int(0, 2);
    if (action === 1 && pendingLive.length > 0) {
      const replaced = random.pick(pendingLive);
      const kept = (inputsOf.get(replaced) ?? []).filter(() => random.chance(0.6));
      const inputs = kept.length > 0 ? kept : [(inputsOf.get(replaced) ?? [])[0]];
      const extra = unspentOutputs(true).filter(outpoint => !inputs.includes(outpoint));
      if (extra.length > 0 && random.chance(0.3)) inputs.push(random.pick(extra));
      [...live]
        .filter(hash => inputsOf.get(hash)?.some(input => inputs.includes(input)))
        .forEach(evict);
      broadcast(inputs);
    } else if (action === 2 && pendingLive.length > 0) {
      const confirmable = pendingLive.filter(hash =>
        (inputsOf.get(hash) ?? []).every(input => confirmed.has(parentOf(input))),
      );
      if (confirmable.length === 0) continue;
      const hash = random.pick(confirmable);
      confirmed.add(hash);
      const op = operations.find(candidate => candidate.hash === hash);
      if (op) op.blockHeight = height++;
    } else {
      const source = unspentOutputs(false);
      if (source.length === 0) continue;
      broadcast([...new Set([random.pick(source), random.pick(source)])]);
    }
  }

  const reportedHashes = new Set(["funding-a", "funding-b", "funding-c", "funding-d"]);
  operations.forEach(op => {
    if (live.has(op.hash) || random.chance(0.5)) reportedHashes.add(op.hash);
  });
  const accountSpentOutpoints = new Set(operations.flatMap(op => op.extra.inputs));
  return { operations, reportedHashes, accountSpentOutpoints, liveHashes: live };
}

const parentOf = (outpoint: string) => outpoint.slice(0, outpoint.lastIndexOf("-"));
const isStale = (op: Op) => op.blockHeight === null && NOW > Date.parse(op.date) + EXPIRY;
const beats = (rival: Op, op: Op, reportedHashes: Set<string>) => {
  if ((rival.blockHeight !== null) !== (op.blockHeight !== null)) return rival.blockHeight !== null;
  if ((rival.blockHeight ?? -1) !== (op.blockHeight ?? -1)) {
    return (rival.blockHeight ?? -1) > (op.blockHeight ?? -1);
  }
  if (reportedHashes.has(rival.hash) !== reportedHashes.has(op.hash)) {
    return reportedHashes.has(rival.hash);
  }
  const dates = Date.parse(rival.date) - Date.parse(op.date);
  return dates === 0 ? rival.hash > op.hash : dates > 0;
};
const rivalsOf = (op: Op, operations: Op[]) =>
  operations.filter(
    other => other.hash !== op.hash && other.extra.inputs.some(i => op.extra.inputs.includes(i)),
  );

const select = (
  { operations, reportedHashes, accountSpentOutpoints }: Scenario,
  ops = operations,
) => selectLiveOperations(ops, reportedHashes, accountSpentOutpoints, NOW, EXPIRY);

const hashSet = (operations: Op[]) => new Set(operations.map(op => op.hash));

describe("selectLiveOperations properties", () => {
  const scenarios = Array.from({ length: RUNS }, (_, seed) => ({
    seed,
    ...generateAnyGraph(seed),
  }));

  it("counts no two transactions spending the same output", () => {
    for (const scenario of scenarios) {
      const spent = select(scenario).balanceOperations.flatMap(op => op.extra.inputs);
      expect({ seed: scenario.seed, duplicated: spent.length !== new Set(spent).size }).toEqual({
        seed: scenario.seed,
        duplicated: false,
      });
    }
  });

  it("counts a pending transaction only when every parent it has in the history counts", () => {
    for (const scenario of scenarios) {
      const balance = hashSet(select(scenario).balanceOperations);
      const known = hashSet(scenario.operations);
      const broken = scenario.operations.filter(
        op =>
          balance.has(op.hash) &&
          op.extra.inputs.some(
            input => known.has(parentOf(input)) && !balance.has(parentOf(input)),
          ),
      );
      expect({ seed: scenario.seed, broken: broken.map(op => op.hash) }).toEqual({
        seed: scenario.seed,
        broken: [],
      });
    }
  });

  it("always counts a confirmed transaction", () => {
    for (const scenario of scenarios) {
      const balance = hashSet(select(scenario).balanceOperations);
      const missing = scenario.operations.filter(
        op => op.blockHeight !== null && !balance.has(op.hash),
      );
      expect({ seed: scenario.seed, missing: missing.map(op => op.hash) }).toEqual({
        seed: scenario.seed,
        missing: [],
      });
    }
  });

  it("shows every counted operation and no orphan in the history", () => {
    for (const scenario of scenarios) {
      const { historyOperations, balanceOperations, orphanedHashes } = select(scenario);
      const history = hashSet(historyOperations);
      const notShown = balanceOperations.filter(op => !history.has(op.hash));
      const shownOrphans = historyOperations.filter(op => orphanedHashes.has(op.hash));
      expect({
        seed: scenario.seed,
        notShown: notShown.map(op => op.hash),
        shownOrphans: shownOrphans.map(op => op.hash),
      }).toEqual({ seed: scenario.seed, notShown: [], shownOrphans: [] });
    }
  });

  it("does not depend on the order of the operations", () => {
    for (const scenario of scenarios) {
      const shuffled = makeRandom(scenario.seed + RUNS).shuffle(scenario.operations);
      const inOrder = select(scenario);
      const reordered = select(scenario, shuffled);
      expect({
        seed: scenario.seed,
        balance: [...hashSet(reordered.balanceOperations)].sort(),
        history: [...hashSet(reordered.historyOperations)].sort(),
      }).toEqual({
        seed: scenario.seed,
        balance: [...hashSet(inOrder.balanceOperations)].sort(),
        history: [...hashSet(inOrder.historyOperations)].sort(),
      });
    }
  });
});

describe("selectLiveOperations on histories a mempool can produce", () => {
  const histories = Array.from({ length: RUNS }, (_, seed) => ({
    seed,
    ...generateMempoolHistory(seed),
  }));

  it("counts every transaction still in the mempool or the chain", () => {
    for (const history of histories) {
      const balance = hashSet(select(history).balanceOperations);
      const missing = [...history.liveHashes].filter(hash => !balance.has(hash));
      expect({ seed: history.seed, missing }).toEqual({ seed: history.seed, missing: [] });
    }
  });

  it("drops a pending transaction only for a reason", () => {
    for (const history of histories) {
      const { operations, reportedHashes } = history;
      const balance = hashSet(select(history).balanceOperations);
      const known = hashSet(operations);
      const unexplained = operations.filter(op => {
        if (balance.has(op.hash) || op.blockHeight !== null) return false;
        const gone = isStale(op) && !reportedHashes.has(op.hash);
        const beaten = rivalsOf(op, operations).some(
          rival =>
            beats(rival, op, reportedHashes) &&
            (rival.blockHeight !== null || balance.has(rival.hash)),
        );
        const deadParent = op.extra.inputs.some(
          input => known.has(parentOf(input)) && !balance.has(parentOf(input)),
        );
        return !gone && !beaten && !deadParent;
      });
      expect({ seed: history.seed, unexplained: unexplained.map(o => o.hash) }).toEqual({
        seed: history.seed,
        unexplained: [],
      });
    }
  });
});
