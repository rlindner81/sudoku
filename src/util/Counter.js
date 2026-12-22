const TIME_UNITS = [
  ["ms", 1000],
  ["sec", 60],
  ["min", 60],
  ["hour", 24],
  ["day", null],
];

function timeDiffToString(timeDiff) {
  let unit = "ms";
  for (const [label, limit] of TIME_UNITS) {
    unit = label;
    if (limit !== null && limit <= timeDiff) {
      timeDiff /= limit;
    } else {
      break;
    }
  }
  return `${timeDiff % 1 !== 0 ? timeDiff.toFixed(1) : timeDiff} ${unit}`;
}

/**
 * Counter to track time and number of calls.
 */
export default class Counter {
  constructor(name) {
    const now = Date.now();
    this.calls = 1;
    this.name = name ?? "measure";
    this.startTime = now;
    this.lastCallTime = now;
  }

  log(additionalLogs = null) {
    const now = Date.now();
    const logs = [
      this.name,
      `total ${timeDiffToString(now - this.startTime)}`,
      `delta ${timeDiffToString(now - this.lastCallTime)}`,
      `call ${this.calls++}`,
    ];
    if (additionalLogs) {
      for (const [logKey, value] of Object.entries(additionalLogs)) {
        logs.push(`${logKey} ${value}`);
      }
    }
    this.lastCallTime = now;
    console.log(logs.join(" | "));
  }

  logEvery(frequency = 100, additionalLogs = null) {
    if (this.calls % frequency !== 0) {
      this.calls++;
      return;
    }
    this.log(additionalLogs);
  }
}
