export type Category = "Logs" | "Metrics" | "Traces" | "Deployments";
type Evidence = [
  id: string,
  category: Category,
  target: string,
  label: string,
  content: string,
];
type Option = [id: string, label: string, reason: string];
export interface Incident {
  id: string;
  title: string;
  severity: number;
  company: string;
  time: string;
  brief: string;
  nodes: [string, "Healthy" | "Degraded" | "Busy"][];
  edges: [number, number][];
  metrics: [string, string][];
  queries: Evidence[];
  causes: Option[];
  fixes: Option[];
  cause: string;
  fix: string;
  explanation: string;
  follow: string;
}
export const cases: Incident[] = [
  {
    id: "phantom",
    title: "The Phantom Timeout",
    severity: 1,
    company: "Atlas Commerce",
    time: "14:06",
    brief:
      "Checkout requests are timing out, but customers can still browse the store.",
    nodes: [
      ["Client", "Healthy"],
      ["Gateway", "Healthy"],
      ["Checkout", "Degraded"],
      ["PostgreSQL", "Healthy"],
      ["Redis", "Healthy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    metrics: [
      ["Checkout errors", "34%"],
      ["Latency p99", "8.4s"],
      ["Browsing", "Healthy"],
    ],
    queries: [
      [
        "routes",
        "Logs",
        "Gateway",
        "Inspect upstream responses",
        "14:06:02 POST /checkout 504 upstream timeout\n14:06:02 GET /products 200\nOther routes 2xx · retries unchanged",
      ],
      [
        "db",
        "Metrics",
        "PostgreSQL",
        "Check database headroom",
        "CPU 28%   connections 42% utilized\nQuery p95 17ms   lock waits flat",
      ],
      [
        "pay",
        "Logs",
        "Payments",
        "Check provider responses",
        "14:06–14:10  POST /charge  2xx\nNo throttling on requests reaching provider",
      ],
      [
        "span",
        "Traces",
        "Checkout",
        "Follow a slow checkout",
        "POST /checkout  5051ms\n├ pool.acquire  5000ms\n├ SQL.select      16ms\n└ order.build     35ms",
      ],
      [
        "cache",
        "Metrics",
        "Redis",
        "Inspect cache health",
        "Hit rate 96%   p95 2ms   evictions 0\nNo shift since 13:45",
      ],
      [
        "release",
        "Deployments",
        "Checkout",
        "Review release diff",
        "14:05  config rollout · only change\n- DB_POOL_MAX=60\n+ DB_POOL_MAX=10\n14:06  first timeout",
      ],
      [
        "errors",
        "Logs",
        "Checkout",
        "Sample replica errors",
        "14:06:03 PoolAcquireTimeout: no available DB connection after 5000ms\nRepeated on all replicas · no payment auth errors",
      ],
      [
        "pool",
        "Metrics",
        "Checkout",
        "Check resource contention",
        "Per replica · DB pool\nactive 10/10   pending 120   acquire p95 5s\nDemand unchanged since 13:45",
      ],
    ],
    causes: [
      [
        "redis",
        "Redis eviction storm",
        "Redis kept a 96% hit rate with no evictions.",
      ],
      ["pool", "A reduced pool limit exhausted checkout connections", ""],
      [
        "cpu",
        "PostgreSQL CPU saturation",
        "Database CPU was only 28% and queries stayed fast.",
      ],
      [
        "payment",
        "Payment provider outage",
        "Charges succeeded whenever checkout reached the provider.",
      ],
      [
        "tls",
        "Gateway TLS validation failure",
        "Calls reached checkout and waited for connections. TLS had already succeeded.",
      ],
    ],
    fixes: [
      [
        "retry",
        "Add gateway retries",
        "Retries put more demand on an already full pool.",
      ],
      [
        "flush",
        "Flush Redis",
        "Clearing a healthy cache increases database demand.",
      ],
      [
        "restore",
        "Restore the previous pool limit and monitor DB headroom",
        "",
      ],
      [
        "restart",
        "Restart all PostgreSQL instances",
        "Restarts disrupt healthy queries and leave the application limit in place.",
      ],
    ],
    cause: "pool",
    fix: "restore",
    explanation:
      "A configuration release cut each replica’s pool from 60 connections to 10. Checkout spent five seconds waiting for a slot even though SQL took only 16 ms. Restoring the safe limit relieves the queue while the database still has capacity.",
    follow:
      "Validate pool limits against a total connection budget and alert on acquisition delays.",
  },
  {
    id: "echo",
    title: "The Echo Chamber",
    severity: 2,
    company: "RelayDesk",
    time: "09:42",
    brief:
      "Webhook deliveries are running 22 minutes late despite steady incoming traffic.",
    nodes: [
      ["API", "Healthy"],
      ["Queue", "Busy"],
      ["Workers", "Busy"],
      ["Destination", "Degraded"],
      ["Ledger", "Healthy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    metrics: [
      ["Delivery lag", "22m"],
      ["Backlog", "Rising"],
      ["API success", "99.9%"],
    ],
    queries: [
      [
        "out",
        "Metrics",
        "Destination",
        "Inspect webhook latency",
        "09:38  p95 3200ms\n09:42  p95   85ms (baseline)\nOccasional 503s persist · most requests 2xx",
      ],
      [
        "in",
        "Logs",
        "API",
        "Sample incoming events",
        "09:37–09:42  ingress ~200/s (steady)\nDuplicate event IDs: 0",
      ],
      [
        "load",
        "Metrics",
        "Workers",
        "Check worker scaling",
        "CPU 97% · temporary scale-out\nAttempts/s +65% · retry share still high",
      ],
      [
        "retry",
        "Logs",
        "Workers",
        "Compare delivery attempts",
        "09:42:00.002 evt_45 retry scheduled delay=0ms attempt=1\n09:42:00.009 evt_45 retry scheduled delay=0ms attempt=1\n09:42:00.015 evt_45 retry scheduled delay=0ms attempt=1",
      ],
      [
        "ledger",
        "Metrics",
        "Ledger",
        "Check storage pressure",
        "Write p95 steady 4ms · errors 0 · capacity 31%\nRepeated writes clustered on same event IDs",
      ],
      [
        "config",
        "Deployments",
        "Workers",
        "Review worker rollout",
        "09:30 delivery policy\nretry.delay: exponential → 0ms\nrepublish.preserveAttempt: true → false",
      ],
      [
        "mix",
        "Metrics",
        "Queue",
        "Break down queued messages",
        "Retry 87%   Original 13%\nNew events steady · enqueue errors 0",
      ],
      [
        "span",
        "Traces",
        "Workers",
        "Trace a failed delivery",
        "+0ms  deliver evt_45 attempt=1 → 503\n+1ms  republish evt_45 attempt=null\n+2ms  consume evt_45 attempt=1",
      ],
    ],
    causes: [
      ["storm", "Immediate retries with reset attempt counters", ""],
      [
        "traffic",
        "Ingress traffic surge",
        "The API still ingested 200 unique events per second.",
      ],
      [
        "queue",
        "Queue storage failure",
        "Enqueues worked and traces showed immediate redelivery.",
      ],
      [
        "out",
        "Permanent destination outage",
        "Latency recovered and most webhooks succeeded.",
      ],
      [
        "ledger",
        "Attempt ledger bottleneck",
        "Ledger writes stayed fast with spare capacity.",
      ],
    ],
    fixes: [
      [
        "scale",
        "Double the worker count only",
        "Extra workers accelerated the same loop.",
      ],
      [
        "api",
        "Increase API retry rates",
        "Additional ingress attempts cannot break a delivery loop.",
      ],
      [
        "drop",
        "Discard all queued events",
        "This loses legitimate events and the next failure starts the loop again.",
      ],
      [
        "rollback",
        "Restore bounded backoff and counters, then rate-limit the drain",
        "",
      ],
    ],
    cause: "storm",
    fix: "rollback",
    explanation:
      "A short webhook slowdown triggered a faulty retry policy. Republished failures lost their attempt count and returned immediately, crowding out new work. Preserving counts and spacing retries caps the loop so workers can safely drain the backlog.",
    follow:
      "Set retry budgets, isolate exhausted messages in a dead-letter queue and make delivery duplicate-safe.",
  },
  {
    id: "expiry",
    title: "The Expiry Wave",
    severity: 1,
    company: "Beacon Travel",
    time: "11:00",
    brief:
      "Thousands of flight searches slow to a crawl at the top of every hour.",
    nodes: [
      ["Client", "Healthy"],
      ["Search API", "Degraded"],
      ["Cache", "Healthy"],
      ["Database", "Busy"],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
    metrics: [
      ["Search p99", "12s"],
      ["DB CPU", "96%"],
      ["Ingress", "Steady"],
    ],
    queries: [
      [
        "query",
        "Logs",
        "Database",
        "Compare query signatures",
        "10:00 & 11:00  connections OK\nSELECT availability · fingerprint 7ea\nSame query shape as healthy window",
      ],
      [
        "rate",
        "Metrics",
        "Search API",
        "Compare arrival rates",
        "09:55 501/s   10:00 499/s\n10:55 498/s   11:00 502/s",
      ],
      [
        "trace",
        "Traces",
        "Search API",
        "Compare two searches",
        "10:59:58 cache hit 12ms\n11:00:02 cache miss → SQL queue 11.8s → fetch 23ms",
      ],
      [
        "edge",
        "Logs",
        "Gateway",
        "Review edge traffic",
        "11:00  bot signatures normal · no auth loops\nTimeout and retry policy unchanged",
      ],
      [
        "keys",
        "Metrics",
        "Cache",
        "Inspect key churn",
        "10:00 & 11:00  misses 4% → 93%\n8,420 hot keys expired in 2s\nCPU and memory normal",
      ],
      [
        "change",
        "Deployments",
        "Cache",
        "Inspect refresh settings",
        "Last release · all hot keys\nrefresh at HH:00   TTL 3600s\njitter off   coalescing off",
      ],
      [
        "sql",
        "Metrics",
        "Database",
        "Inspect database load",
        "At :00 queries/s ×18 · CPU 96%\nCPU returns to 24% as cache refills",
      ],
      [
        "miss",
        "Logs",
        "Search API",
        "Sample concurrent requests",
        "11:00:01.001 req_a MISS LHR-CDG → SQL start\n11:00:01.001 req_b MISS LHR-CDG → SQL start\n11:00:01.002 req_c MISS LHR-CDG → SQL start",
      ],
    ],
    causes: [
      [
        "demand",
        "External demand spike",
        "Arrival rate held near 500 searches per second.",
      ],
      [
        "hardware",
        "Cache hardware failure",
        "The cache was healthy and reported scheduled expirations.",
      ],
      [
        "sql",
        "Newly inefficient SQL query",
        "The query fingerprint stayed the same. Volume increased.",
      ],
      ["stampede", "Synchronized expiry triggered a cache stampede", ""],
      [
        "gateway",
        "Gateway retry loop",
        "Ingress stayed flat and distinct requests independently missed the cache.",
      ],
    ],
    fixes: [
      [
        "stagger",
        "Undo synchronized TTLs, stagger refreshes and coalesce misses",
        "",
      ],
      [
        "flush",
        "Flush every cache key",
        "Another mass eviction immediately recreates the surge.",
      ],
      [
        "disable",
        "Disable caching permanently",
        "This sends every search to the overloaded database.",
      ],
      [
        "retry",
        "Increase gateway retries",
        "Retries duplicate work during the spike.",
      ],
    ],
    cause: "stampede",
    fix: "stagger",
    explanation:
      "Identical one-hour lifetimes expired thousands of hot keys together. Concurrent searches rebuilt the same entries independently, multiplying SQL traffic eighteenfold. Staggering expiry spreads the load and sharing one rebuild per key stops duplicate queries.",
    follow:
      "Add random TTL jitter, serve stale results while refreshing where safe, and alert on falling hit rates.",
  },
];
