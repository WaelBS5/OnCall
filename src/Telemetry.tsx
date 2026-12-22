import type { Category } from "./incidents";

// Snapshots in chronological order unless the axis lists comparison groups.
// Keep units and sampling windows explicit instead of extracting numbers from logs.
type Series = [label: string, unit: string, values: number[], axis?: string];
export const series: Record<string, Series> = {
  "flag.impact": ["Eligible users", "%", [1, 100], "Before|After"],
  "drain.impact": ["Handover success", "%", [99, 69], "Before|After"],
  "prefetch.impact": ["Reserved deliveries", "", [1, 380], "Before|After"],
  "bytes.impact": ["Inode utilization", "%", [24, 100], "Before|After"],
  "nulls.impact": ["Null cohort retained", "%", [100, 0], "Before|After"],
  "cursor.impact": ["Tied timestamps", "", [1, 47], "Normal|Burst"],
  "phantom.pool": [
    "Pending requests per replica",
    "",
    [0, 0, 1, 16, 42, 89, 120],
  ],
  "phantom.db": ["Database CPU", "%", [25, 26, 28, 26, 29, 27, 28]],
  "phantom.cache": ["Cache hits", "%", [96, 96, 96, 96, 96, 96, 96]],
  "echo.mix": ["Retry share", "%", [3, 4, 19, 41, 68, 82, 87]],
  "echo.out": ["Destination p95", "ms", [85, 85, 3200, 210, 90, 86, 85]],
  "echo.load": ["Worker CPU", "%", [44, 45, 66, 79, 91, 97, 97]],
  "expiry.keys": ["Cache misses", "%", [4, 4, 4, 4, 4, 4, 93]],
  "expiry.sql": ["Database CPU", "%", [24, 24, 24, 24, 24, 24, 96]],
  "expiry.rate": ["Arrivals", "/s", [498, 501, 502, 499, 500, 498, 502]],
  "drafts.delay": ["Replay lag", "s", [0.1, 91], "Reader 1|Reader 2"],
  "canary.split": ["Failed requests", "%", [0, 100], "Stable|Canary"],
  "minutes.clock": ["Clock offset", "s", [1, 3600], "Median|Vessel 17"],
  "shard.lag": [
    "Partition 7 throughput",
    "/s",
    [3000, 1000],
    "Incoming|Drained",
  ],
  "index.impact": ["Rows visited", "", [38, 8200159], "Before|After"],
  "lock.impact": ["Row lock wait", "ms", [2, 30000], "Before|After"],
  "ports.impact": ["Zone B ports in use", "%", [45, 48, 61, 72, 89, 99, 100]],
  "dns.impact": [
    "Private answers on public DNS",
    "%",
    [0, 0, 0, 44, 86, 100, 100],
  ],
  "mtu.impact": ["Packet delivery", "%", [100, 0], "1420 B|1421 B"],
  "probe.impact": [
    "Uptime at restart",
    "s",
    [30, 30, 30, 30],
    "Boot 1|Boot 2|Boot 3|Boot 4",
  ],
  "taint.impact": ["Eligible nodes", "", [12, 0], "Before|After"],
  "claims.impact": ["Tokens with roles", "%", [100, 0], "Before|After"],
  "skew.impact": ["Clock behind UTC", "s", [90, 0], "West|East"],
  "vary.impact": ["Variants per path", "", [6, 1], "Before|After"],
  "poison.impact": ["Partition 6 commits", "/s", [70, 69, 71, 0, 0, 0, 0]],
  "vectors.impact": ["Recall at five", "%", [94, 9], "A on A|B on A"],
  "loop.impact": ["Replies matched", "%", [100, 0], "Before|After"],
  "tokens.impact": ["Median output tokens", "", [390, 128], "Before|After"],
  "join.impact": ["Rows per order", "", [1, 1.64], "Before|After"],
  "midnight.impact": [
    "Window length",
    "min",
    [1500, 1440],
    "Calendar|Selected",
  ],
  "roll.impact": ["Write errors", "%", [100, 0], "v1|v2"],
  "leader.impact": ["Duplicates", "%", [0, 12], "Normal|Long pause"],
  "burst.impact": ["Delivered CPU", "%", [80, 20], "Funded|Depleted"],
  "ttl.impact": ["Key lifetime", "s", [60, 60000], "Before|After"],
  "oom.impact": ["Resident memory", "Mi", [360, 364, 480, 682, 812, 957, 1024]],
  "fanout.impact": ["Slow responses", "%", [1, 33], "One tile|Whole map"],
  "batch.impact": ["Live queue wait", "ms", [40, 18000], "Isolated|Shared"],
  "training.impact": ["Successful reads", "%", [100, 0], "v8|v9"],
  "quota.impact": [
    "Daily allowance used",
    "%",
    [65, 100],
    "Yesterday noon|Today noon",
  ],
  "format.impact": ["Price ratio", "×", [1, 100], "Before|After"],
};
function Chart({ data: [label, unit, values, axis] }: { data: Series }) {
  const max = unit === "%" ? 100 : Math.max(...values);
  const labels = axis?.split("|");
  const pts = values.map((v, i) => [
    3 + (294 * i) / (values.length - 1),
    64 - (58 * v) / max,
  ]);
  return (
    <figure aria-label={label}>
      <figcaption>{label}</figcaption>
      {labels ? (
        values.map((v, i) => (
          <div className="plot" key={i}>
            {labels[i]}
            <meter aria-label={labels[i]} value={v} max={max} />
            {v}
            {unit}
          </div>
        ))
      ) : (
        <>
          <svg
            className="graph"
            viewBox="0 0 300 68"
            role="img"
            aria-label={values.join(", ") + unit}
          >
            <path
              d="M0 6H300M0 35H300M0 64H300"
              stroke="#394149"
              strokeDasharray="3 3"
            />
            <polyline
              points={pts.join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            {pts.map(([x, y], i) => (
              <circle cx={x} cy={y} r={3} fill="currentColor" key={i}>
                <title>
                  {values[i]}
                  {unit}
                </title>
              </circle>
            ))}
          </svg>
          <div className="row">
            <small>
              −6 min · {values[0]}
              {unit}
            </small>
            <small>
              Alert · {values.at(-1)}
              {unit}
            </small>
          </div>
        </>
      )}
    </figure>
  );
}
export function Signal({
  category,
  text,
  target,
  time,
  code,
}: {
  category: Category;
  text: string;
  target: string;
  time: string;
  code: string;
}) {
  const rows = text.split("\n");
  return (
    <div className="signal" aria-live="polite">
      <small>
        {time} UTC · {target} / {category}
      </small>
      {category === "Metrics" && series[code] && <Chart data={series[code]} />}
      {category === "Traces" ? (
        <ol className="spans">
          {rows
            .flatMap((r) => r.split(" → "))
            .map((row, i) => (
              <li key={i}>{row}</li>
            ))}
        </ol>
      ) : (
        <pre>
          {rows.map((row, i) => (
            <span
              key={i}
              className={
                category === "Deployments"
                  ? row.startsWith("-")
                    ? "bad"
                    : row.startsWith("+")
                      ? "good"
                      : "amber"
                  : ""
              }
            >
              {category === "Logs"
                ? "› "
                : category === "Deployments" && !row.match(/^[+-]/)
                  ? "Δ "
                  : ""}
              {row}
              {"\n"}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}
